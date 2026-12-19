# Telemetry cho portfolio web (OpenTelemetry → Langfuse)

Ngày: 2026-12-18
Trạng thái: chờ duyệt

## Vì sao

Agent chat chạy production nhưng app không có telemetry nào: khi agent lỗi, chậm hay tốn
quota, không có dữ liệu để biết vì đâu. Cần trace đầy đủ cho cả request Next.js lẫn các
lời gọi AI SDK, gửi về một backend có thể query và alert.

## Mục tiêu (5 nhóm)

1. **Lỗi**: provider 429/hết quota, stream lỗi giữa chừng, user abort, orphan tool call.
2. **Độ trễ**: time-to-first-token, tổng thời gian request, thời gian từng step.
3. **Token & quota**: usage mỗi request, phát hiện history dài bất thường, đếm request/ngày.
4. **Hành vi agent**: tool nào được gọi, tool lỗi, số step mỗi request, finish reason.
5. **Cảnh báo**: alert khi error rate hoặc latency vượt ngưỡng.

## Không làm (non-goals)

- OTel phía browser để đo tool chạy client - để sau (tools không có `execute` phía server
  nên không có span `execute_tool` trong trace server).
- Export metrics (`gen_ai.client.inference.duration` histogram qua MeterProvider) - độ
  trễ đã có từ duration của span; thêm metrics khi thật sự cần.
- Log export, error tracking ngoài OTel, self-host Langfuse.

## Ràng buộc

- Next.js 16.5.1, AI SDK 7.1.5 (`streamText` ở `apps/web/src/app/api/agent-chat/route.ts`).
- Telemetry AI SDK giữ **mặc định**: `recordInputs`/`recordOutputs` bật (người dùng đã chốt).
- Langfuse Hobby: 50k units/tháng, 30 ngày data access, 2 alert, OTLP **HTTP** (không gRPC).
- Không có `instrumentation.ts` hay package OTel nào trong repo hiện tại.

## Các hướng đã cân nhắc

- **A. OTel chuẩn + xuất OTLP ra provider ngoài** - đủ cả 5 nhóm, query/alert linh hoạt. ✅ chọn.
- B. Chỉ Vercel Observability - ít setup nhưng alert hạn chế, không đạt nhóm 5.
- C. Instrument trước, exporter sau - không có giá trị production ngay.

Provider (sau khi đọc pricing New Relic / Langfuse / Honeycomb): chọn **Langfuse Hobby**
vì tập trung đúng LLM/agent observability (token/cost, session, trace graph), OTLP native,
free tier đủ cho traffic portfolio. New Relic mạnh alerting/APM tổng quát nhưng free tier
chỉ ~8 ngày retention, 1 user; Honeycomb Free toàn diện nhất nhưng ít chiều sâu LLM hơn.
Cả ba đều nhận OTLP nên đổi provider sau này chỉ là đổi env.

## Thiết kế

### Luồng dữ liệu

`streamText` (/api/agent-chat) → telemetry events của AI SDK → integration
`@ai-sdk/otel` → OTel SDK do `@vercel/otel` dựng → OTLP HTTP → Langfuse
`/api/public/otel`.

### Packages (apps/web)

`@vercel/otel`, `@ai-sdk/otel`, `@opentelemetry/api` (kèm `@opentelemetry/sdk-logs`,
`@opentelemetry/api-logs`, `@opentelemetry/instrumentation` theo hướng dẫn Next.js cho
`@vercel/otel`).

### instrumentation.ts

Tạo `apps/web/src/instrumentation.ts` (Next.js 16 dùng `src/` nên file nằm trong `src/`,
ngoài `app/`):

```ts
import { registerOTel } from '@vercel/otel';
import { registerTelemetry } from 'ai';
import { OpenTelemetry } from '@ai-sdk/otel';

export function register() {
  if (!process.env.OTEL_EXPORTER_OTLP_ENDPOINT) return;
  registerOTel({ serviceName: 'portfolio-web' });
  registerTelemetry(new OpenTelemetry());
}
```

Next.js tự gọi `register()` một lần đầu mỗi server process, trước request đầu tiên.
Không set endpoint → không đăng ký gì: đây là **kill switch tự nhiên** (tắt bằng cách
bỏ env, không cần deploy code).

### Env

Đặt trên Vercel (Production) và `.env.local` khi muốn trace ở dev:

```
OTEL_EXPORTER_OTLP_ENDPOINT=https://cloud.langfuse.com/api/public/otel   # EU; US/JP dùng us./jp.cloud.langfuse.com
OTEL_EXPORTER_OTLP_HEADERS=Authorization=Bearer sk-lf-...,langfuse-project-id=<project-id>,x-langfuse-ingestion-version=4
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=production   # tuỳ chọn, phân biệt dev/prod trong Langfuse
```

Key Langfuse nằm trong env server-side, không lộ ra client.

### functionId

Thêm vào call `streamText` trong `route.ts`:

```ts
telemetry: { functionId: 'agent-chat' },
```

để span root mang định danh chức năng (đặt tên span `invoke_agent agent-chat` bằng
`new OpenTelemetry({ agentSpanName: 'functionId' })` nếu thấy hữu ích).

### Mapping 5 nhóm → dữ liệu có sẵn

| Nhóm | Nguồn dữ liệu |
|---|---|
| 1. Lỗi | span status + `error.*` trên `invoke_agent`/`chat`; HTTP status của span Next.js; trace kết thúc sớm khi abort |
| 2. Độ trễ | duration span `invoke_agent`, `step {n}`, `chat {modelId}`; TTFT attributes của chat span |
| 3. Token/quota | `gen_ai.usage.input_tokens`/`output_tokens` trên chat span; đếm trace/ngày |
| 4. Hành vi | `gen_ai.tool.name` trong tool-call parts, số step/request, finish reason |
| 5. Cảnh báo | 2 alert cấu hình tay trong Langfuse UI (đề xuất: error rate + latency p95) |

### Quyền riêng tư

Giữ mặc định AI SDK nghĩa là tin nhắn của khách (input/output) được ghi sang Langfuse.
Langfuse Hobby giữ 30 ngày. Đổi ý sau này: `telemetry: { recordInputs: false,
recordOutputs: false }` (per-call) mà không cần đổi hạ tầng.

### Test & verify

- Unit test cho helper gate env (tách hàm thuần khỏi `instrumentation.ts` nếu cần).
- CI không có credentials Langfuse nên **không** test exporter: kiểm bằng
  `pnpm turbo run lint typecheck test build` + manual trace thật trên Langfuse ở dev.
- **Self-audit trace** (theo Langfuse skill): sau khi implement, chạy thật agent một lượt,
  fetch trace vừa tạo từ Langfuse (CLI/API), đối chiếu với
  https://langfuse.com/docs/observability/best-practices (luôn fetch mới, không audit từ
  trí nhớ), sửa các gap rồi chạy lại. Cần project Langfuse thật (việc tay của người dùng).

### Session grouping

Chat UI có nhiều cuộc trò chuyện. Gắn chat id vào trace để gom các lượt của cùng một
hội thoại (nhóm 4 dễ đọc hơn nhiều):

- Client gửi kèm `chatId` trong body của `/api/agent-chat`.
- Route: `runtimeContext: { chatId }` + `telemetry.includeRuntimeContext: { chatId: true }`
  (giá trị không hợp lệ thì bỏ qua, không chặn request).
- `new OpenTelemetry({ enrichSpan })` map `runtimeContext.chatId` sang
  `langfuse.session.id` trên mọi span.

### Việc làm tay một lần (phía người dùng)

1. Tạo account Langfuse, chọn region, tạo project `portfolio`, lấy public/secret key + project id.
2. Set 3 env ở trên vào Vercel Production.
3. Tạo 2 alert trong Langfuse.

## Quyết định tôi tự đưa ra (xem lại khi duyệt)

- Gate instrumentation theo `OTEL_EXPORTER_OTLP_ENDPOINT` thay vì luôn đăng ký.
- Không dùng MeterProvider cho metric inference duration ở bước này.
- Dùng chung một Langfuse project cho dev/prod, phân biệt bằng `deployment.environment.name`.
- `functionId: 'agent-chat'`.
