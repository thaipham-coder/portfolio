# Agent

Agent trả lời câu hỏi về nội dung portfolio bằng 5 tool đọc dữ liệu; câu trả lời kèm thẻ dữ liệu render ngay trong tin nhắn. Không còn bridge điều khiển giao diện, policy, WebMCP, confirm hay highlight.

## Luồng

```
AgentConsole (components/agent-console.tsx)
  → parseConsoleCommand (console-parser.ts)        # /help, /clear
  → useChat gửi câu hỏi tới POST /api/agent-chat
  → model gọi tool đọc (model/tools.ts)
  → onToolCall → runReadTool(name, input, deps)     # model/read-tools.ts
  → addToolOutput(output)                           # một object: fact cho model + props cho thẻ
  → ToolWidget (components/agent/tool-widget.tsx) render component presentational
  → follow-ups.ts gợi ý câu hỏi tiếp theo từ tool cuối đã chạy
```

- `model/tools.ts` khai báo 5 tool AI SDK **không** `execute`: `get_profile`, `get_experience`, `get_projects(slugs?)`, `search_blog(query)`, `get_availability(date)`. Server chỉ chuyển tool call về client; `use-agent-console.tsx` chạy `runReadTool` rồi báo output qua `addToolOutput`.
- `model/read-tools.ts`: `runReadTool` thuần (ngoài `fetchSlots` inject được) trả `ReadToolOutput`. Lỗi tham số trả `{ kind: 'error', message }`; `get_availability` lỗi trả `{ kind: 'availability', date, slots: [], timezone, error: 'Không tải được khung giờ trống. Vui lòng thử lại.' }`.
- Thẻ: `components/agent/tool-widget.tsx` map `kind` sang component presentational (`experience`, `projects`, `blog`, `availability`); `chat-view.tsx` render thẻ **sau** phần text và chỉ cho tool cuối có output render được. Nút "Mở form đặt lịch" của thẻ availability chỉ gọi `onOpenBooking` do người dùng bấm; chat không bao giờ tự gửi đặt lịch.
- `console-parser.ts` chỉ còn `/help`, `/clear`; `/clear` xóa cả thread (tin model + log lệnh).
- `model/system-prompt.ts`: `buildSystemPrompt()` chèn ngày hôm nay và hướng dẫn agent trả lời 1–2 câu dựa trên dữ liệu tool.

## Model

Provider: **Sandbase** (`@ai-sdk/openai-compatible`, endpoint `https://api.sandbase.ai/v1`). Khi chưa set `SANDBASE_API_KEY` + `AGENT_MODEL_PROVIDER`, console vẫn dùng được ở chế độ gõ lệnh tay và `/api/agent-chat` trả 503.

- `POST /api/agent-chat` (`app/api/agent-chat/route.ts`) là nửa server: giữ key ở server và stream tool call về console qua `streamText` + `buildSystemPrompt()`. `maxDuration` của route là 60 giây.
- Route chỉ chặn cross-origin bằng header `Origin` (request không có `Origin` vẫn được phép cho client không phải browser); endpoint **không có auth hay rate limit**. Trước khi bật provider (`SANDBASE_API_KEY`), phải gate `/api/agent-chat` ở tầng deployment (WAF/proxy/edge auth) — nếu không, đây là proxy mở dùng key của chủ site.
- Env (chỉ đọc server-side trong `model/provider.ts`): `AGENT_MODEL_PROVIDER` là model id do Sandbase phục vụ, `SANDBASE_API_KEY` là key trả tiền cho model. Thiếu một trong hai → `getModel()` throw `Agent model chưa được cấu hình` và route trả 503.

## Yêu cầu môi trường

`ai@7` yêu cầu Node >= 22.
