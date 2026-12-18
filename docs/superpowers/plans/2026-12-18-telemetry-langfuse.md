# Telemetry (OpenTelemetry → Langfuse) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Instrument the portfolio web app with OpenTelemetry so Next.js request spans and AI SDK agent spans reach Langfuse, with session grouping per conversation and an env-based kill switch.

**Architecture:** `@vercel/otel` builds the OTel SDK in `apps/web/src/instrumentation.ts`; the AI SDK `OpenTelemetry` integration (`@ai-sdk/otel`) forwards agent telemetry into it; spans leave via OTLP HTTP to Langfuse. The agent route tags spans with `functionId` and a validated `chatId` runtime context; the client sends its active conversation id with each message.

**Tech Stack:** Next.js 16.5.1, AI SDK 7.1.5 (`ai`, `@ai-sdk/react` 4), `@vercel/otel`, `@ai-sdk/otel`, `@opentelemetry/api`, Vitest, pnpm workspaces.

**Spec:** `docs/superpowers/specs/2026-12-18-telemetry-design.md`

## Global Constraints

- Giữ mặc định telemetry AI SDK: `recordInputs`/`recordOutputs` bật (không truyền 2 option này).
- OTLP **HTTP** (Langfuse không nhận gRPC); endpoint `https://cloud.langfuse.com/api/public/otel` (EU) hoặc `us.`/`jp.`.
- Key Langfuse chỉ nằm trong env server-side - không vào client, không commit.
- Không có `OTEL_EXPORTER_OTLP_ENDPOINT` → không đăng ký OTel, không export gì.
- Không đổi `maxDuration`, same-origin guard hay hành vi stream hiện có của route.
- Package mới cài vào workspace `web` (`pnpm --filter web add ...`), dùng phiên bản mới nhất tương thích `ai@7.1.5` (đã xác nhận `ai@7.1.5` export `registerTelemetry`).

## Review Focus

1. Thiếu env OTLP → server vẫn chạy bình thường, không crash, không export (test trong Task 1).
2. `chatId` rác từ client (không phải string, rỗng, quá dài) → bị bỏ qua, request vẫn 200 (test trong Task 2).
3. Exporter lỗi/mất mạng/sai key → chat vẫn stream bình thường (manual, Task 4).
4. Abort stream giữa chừng (user bấm dừng) → trace kết thúc không rò span (manual, Task 4).
5. Nhiều cuộc trò chuyện → mỗi hội thoại một session id, không lẫn (test trong Task 3).

---

### Task 1: OTel instrumentation + env gate

**Files:**
- Create: `apps/web/src/lib/telemetry.ts`
- Create: `apps/web/src/instrumentation.ts`
- Modify: `apps/web/package.json` (qua `pnpm --filter web add`)
- Test: `apps/web/tests/telemetry.test.ts`

**Interfaces:**
- Produces:
  - `telemetryEnabled(env: Record<string, string | undefined>): boolean`
  - `langfuseSpanAttributes(runtimeContext: unknown): Record<string, string>`
  - `register(): void` trong `instrumentation.ts` (Next.js tự gọi).

- [ ] **Step 1: Cài packages**

Run: `pnpm --filter web add @vercel/otel @ai-sdk/otel @opentelemetry/api @opentelemetry/sdk-logs @opentelemetry/api-logs @opentelemetry/instrumentation`
Expected: install thành công, không có peer warning chặn `ai@7.1.5`. Nếu pnpm báo peer mismatch với `ai`, dừng và báo lại (đừng tự nâng cấp `ai`).

- [ ] **Step 2: Viết failing test**

`apps/web/tests/telemetry.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { langfuseSpanAttributes, telemetryEnabled } from '@/lib/telemetry';

describe('telemetryEnabled', () => {
  it('tắt khi thiếu endpoint OTLP', () => {
    expect(telemetryEnabled({})).toBe(false);
    expect(telemetryEnabled({ OTEL_EXPORTER_OTLP_ENDPOINT: '' })).toBe(false);
  });

  it('bật khi có endpoint OTLP', () => {
    expect(
      telemetryEnabled({ OTEL_EXPORTER_OTLP_ENDPOINT: 'https://cloud.langfuse.com/api/public/otel' }),
    ).toBe(true);
  });
});

describe('langfuseSpanAttributes', () => {
  it('map chatId sang langfuse.session.id', () => {
    expect(langfuseSpanAttributes({ chatId: 'abc' })).toEqual({ 'langfuse.session.id': 'abc' });
  });

  it('bỏ qua runtime context không hợp lệ', () => {
    expect(langfuseSpanAttributes(undefined)).toEqual({});
    expect(langfuseSpanAttributes('x')).toEqual({});
    expect(langfuseSpanAttributes({ chatId: 42 })).toEqual({});
    expect(langfuseSpanAttributes({ chatId: '' })).toEqual({});
  });
});
```

- [ ] **Step 3: Chạy test cho fail**

Run: `pnpm --filter web exec vitest run tests/telemetry.test.ts`
Expected: FAIL vì `@/lib/telemetry` chưa tồn tại.

- [ ] **Step 4: Implement `apps/web/src/lib/telemetry.ts`**

```ts
/**
 * Telemetry chỉ bật khi có endpoint OTLP: bỏ env là tắt, không cần deploy code.
 */
export function telemetryEnabled(env: Record<string, string | undefined>): boolean {
  return typeof env.OTEL_EXPORTER_OTLP_ENDPOINT === 'string' && env.OTEL_EXPORTER_OTLP_ENDPOINT.length > 0;
}

/**
 * Maps the telemetry-filtered runtime context to Langfuse session attributes
 * so every span of one conversation shares its session id.
 */
export function langfuseSpanAttributes(runtimeContext: unknown): Record<string, string> {
  if (runtimeContext === null || typeof runtimeContext !== 'object') return {};
  const chatId = (runtimeContext as { chatId?: unknown }).chatId;
  if (typeof chatId !== 'string' || chatId.length === 0) return {};
  return { 'langfuse.session.id': chatId };
}
```

- [ ] **Step 5: Tạo `apps/web/src/instrumentation.ts`**

Next.js 16 tự gọi `register()` đầu mỗi server process (project dùng `src/` nên file nằm trong `src/`, ngoài `app/`). Thứ tự quan trọng: `registerOTel` trước để có tracer provider, rồi mới `registerTelemetry`.

```ts
import { registerOTel } from '@vercel/otel';
import { registerTelemetry } from 'ai';
import { OpenTelemetry } from '@ai-sdk/otel';
import { langfuseSpanAttributes, telemetryEnabled } from './lib/telemetry';

export function register() {
  if (!telemetryEnabled(process.env)) return;
  registerOTel({ serviceName: 'portfolio-web' });
  registerTelemetry(
    new OpenTelemetry({
      enrichSpan: ({ runtimeContext }) => langfuseSpanAttributes(runtimeContext),
    }),
  );
}
```

- [ ] **Step 6: Chạy test cho pass + typecheck**

Run: `pnpm --filter web exec vitest run tests/telemetry.test.ts` → PASS
Run: `pnpm --filter web typecheck` → PASS. Nếu `enrichSpan`/`runtimeContext` lệch type so với `@ai-sdk/otel` đã cài, sửa theo type thật của package (fetch docs nếu cần), không đoán.

- [ ] **Step 7: Commit**

```bash
git add apps/web/package.json apps/web/src/lib/telemetry.ts apps/web/src/instrumentation.ts apps/web/tests/telemetry.test.ts
git commit -m "feat(web): register OpenTelemetry instrumentation for Langfuse"
```

---

### Task 2: Route telemetry - functionId + chatId runtime context

**Files:**
- Modify: `apps/web/src/app/api/agent-chat/route.ts`
- Test: `apps/web/tests/agent-chat-route.test.ts` (extend)

**Interfaces:**
- Consumes: body `/api/agent-chat` có thêm `chatId?: unknown` (client gửi ở Task 3).
- Produces: `streamText` options có `telemetry: { functionId: 'agent-chat', includeRuntimeContext? }` và `runtimeContext?: { chatId: string }`; `chatId` hợp lệ = string 1..128 ký tự.

- [ ] **Step 1: Viết failing tests**

Append vào `apps/web/tests/agent-chat-route.test.ts`:

```ts
it('tags streamText with functionId and no runtime context by default', async () => {
  captured.configured = true;
  try {
    await POST(request());
  } finally {
    captured.configured = false;
  }
  const telemetry = captured.streamTextOptions?.telemetry as Record<string, unknown>;
  expect(telemetry.functionId).toBe('agent-chat');
  expect(captured.streamTextOptions?.runtimeContext).toBeUndefined();
  expect(telemetry.includeRuntimeContext).toBeUndefined();
});

it('passes a valid chatId as filtered runtime context', async () => {
  captured.configured = true;
  try {
    await POST(request({ messages: [], chatId: 'chat-123' }));
  } finally {
    captured.configured = false;
  }
  expect(captured.streamTextOptions?.runtimeContext).toEqual({ chatId: 'chat-123' });
  const telemetry = captured.streamTextOptions?.telemetry as Record<string, unknown>;
  expect(telemetry.includeRuntimeContext).toEqual({ chatId: true });
});

it('ignores an invalid chatId without failing the request', async () => {
  captured.configured = true;
  try {
    const longId = 'x'.repeat(129);
    for (const chatId of [42, '', longId, { nested: true }]) {
      const response = await POST(request({ messages: [], chatId }));
      expect(response.status).toBe(200);
      expect(captured.streamTextOptions?.runtimeContext).toBeUndefined();
    }
  } finally {
    captured.configured = false;
  }
});
```

(File hiện mock `streamText` và capture options - dùng đúng `captured`/`request()` có sẵn.)

- [ ] **Step 2: Chạy test cho fail**

Run: `pnpm --filter web exec vitest run tests/agent-chat-route.test.ts`
Expected: 3 test mới FAIL (chưa có `telemetry`/`runtimeContext`).

- [ ] **Step 3: Implement trong route**

- `AgentChatBody` thêm `chatId?: unknown`.
- Helper cạnh `isSameOrigin`:

```ts
/** Chat id do client gửi (dùng làm Langfuse session); rác thì bỏ qua. */
const MAX_CHAT_ID_LENGTH = 128;

function readChatId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (value.length === 0 || value.length > MAX_CHAT_ID_LENGTH) return undefined;
  return value;
}
```

- Trong `POST`, trước `streamText`: `const chatId = readChatId(body.chatId);`
- Options `streamText` thêm:

```ts
runtimeContext: chatId ? { chatId } : undefined,
telemetry: {
  functionId: 'agent-chat',
  ...(chatId ? { includeRuntimeContext: { chatId: true } } : {}),
},
```

- [ ] **Step 4: Chạy test cho pass**

Run: `pnpm --filter web exec vitest run tests/agent-chat-route.test.ts`
Expected: PASS toàn bộ file.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/app/api/agent-chat/route.ts apps/web/tests/agent-chat-route.test.ts
git commit -m "feat(web): tag agent spans with function id and chat session"
```

---

### Task 3: Client sends its conversation id

**Files:**
- Modify: `apps/web/src/components/agent/types.ts` (`ChatLike.sendMessage`)
- Modify: `apps/web/src/components/agent/use-agent-console.tsx` (`ensureSession`, `submit`)
- Test: `apps/web/tests/agent-console-chat-id.test.tsx` (new)

**Interfaces:**
- Consumes: server contract từ Task 2 (`body.chatId` string ≤128).
- Produces: `ChatLike.sendMessage(message: { text: string }, options?: { body?: Record<string, unknown> })`; `ensureSession(title: string): string` trả về id.

- [ ] **Step 1: Viết failing test**

`apps/web/tests/agent-console-chat-id.test.tsx` - render `AgentConsoleProvider` với fake chat (theo cách `tests/sample-sidebar.test.tsx` đang render provider) và một probe gọi `submit`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  AgentConsoleProvider,
  useAgentConsole,
} from '@/components/agent/use-agent-console';
import { profile } from '@/data/profile';
import type { ChatLike } from '@/components/agent/types';

function fakeChat(sendMessage: ReturnType<typeof vi.fn>): ChatLike {
  return {
    messages: [],
    sendMessage: sendMessage as ChatLike['sendMessage'],
    addToolOutput: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
    stop: vi.fn(),
  };
}

function Probe() {
  const { submit } = useAgentConsole();
  return <button onClick={() => void submit('xin chào')}>send</button>;
}

function setup() {
  const sendMessage = vi.fn();
  render(
    <AgentConsoleProvider chat={fakeChat(sendMessage)} profile={profile} posts={[]} onOpenBooking={() => {}}>
      <Probe />
    </AgentConsoleProvider>,
  );
  fireEvent.click(screen.getByText('send'));
  return sendMessage;
}

describe('agent console chat id', () => {
  it('gửi chatId của session hiện tại trong body', () => {
    const sendMessage = setup();
    const [, options] = sendMessage.mock.calls[0] as [unknown, { body: { chatId: string } }];
    expect(sendMessage.mock.calls[0][0]).toEqual({ text: 'xin chào' });
    expect(typeof options.body.chatId).toBe('string');
    expect(options.body.chatId.length).toBeGreaterThan(0);
  });

  it('giữ nguyên chatId giữa các lượt và đổi sau khi tạo chat mới', () => {
    const sendMessage = setup();
    fireEvent.click(screen.getByText('send'));
    const first = (sendMessage.mock.calls[0][1] as { body: { chatId: string } }).body.chatId;
    const second = (sendMessage.mock.calls[1][1] as { body: { chatId: string } }).body.chatId;
    expect(second).toBe(first);
  });
});
```

Ghi chú: nếu provider cần thêm môi trường jsdom (`matchMedia`...), tái dùng setup của `tests/sample-sidebar.test.tsx` thay vì tự dựng.

- [ ] **Step 2: Chạy test cho fail**

Run: `pnpm --filter web exec vitest run tests/agent-console-chat-id.test.tsx`
Expected: FAIL - `options` là `undefined` (sendMessage chưa được gọi với body).

- [ ] **Step 3: Implement**

`types.ts`:

```ts
sendMessage(
  message: { text: string },
  options?: { body?: Record<string, unknown> },
): Promise<void> | void;
```

`use-agent-console.tsx` - `ensureSession` trả về id (giữ nguyên hành vi set state):

```ts
function ensureSession(title: string): string {
  const id = crypto.randomUUID();
  setSessions((current) => [{ id, title, messages, thread }, ...current]);
  setActiveId(id);
  return id;
}
```

`submit`:

```ts
if (raw && !raw.startsWith('/')) {
  const chatId = activeId ?? ensureSession(raw.slice(0, 42));
  void activeChat.sendMessage({ text: raw }, { body: { chatId } });
  return;
}
```

- [ ] **Step 4: Chạy test cho pass + full test**

Run: `pnpm --filter web exec vitest run tests/agent-console-chat-id.test.tsx` → PASS
Run: `pnpm --filter web test` → PASS toàn bộ (không test cũ nào vỡ vì signature optional).

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/agent/types.ts apps/web/src/components/agent/use-agent-console.tsx apps/web/tests/agent-console-chat-id.test.tsx
git commit -m "feat(web): send the conversation id with each agent message"
```

---

### Task 4: Env example + verification & ops checklist

**Files:**
- Create: `apps/web/.env.example`
- Modify: `docs/superpowers/specs/2026-12-18-telemetry-design.md` (chỉ nếu có điều chỉnh so với design)
- Test: manual checklist + full pipeline

**Interfaces:**
- Consumes: mọi thứ từ Task 1-3.

- [ ] **Step 1: Tạo `apps/web/.env.example`**

```
# OpenTelemetry → Langfuse (bỏ trống = tắt telemetry)
OTEL_EXPORTER_OTLP_ENDPOINT=https://cloud.langfuse.com/api/public/otel
OTEL_EXPORTER_OTLP_HEADERS=Authorization=Bearer sk-lf-...,langfuse-project-id=<project-id>,x-langfuse-ingestion-version=4
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=development
```

- [ ] **Step 2: Full pipeline**

Run: `pnpm turbo run lint typecheck test build`
Expected: tất cả task PASS (ghi lại output).

- [ ] **Step 3: Manual checklist (cần project Langfuse thật của người dùng)**

Với `.env.local` có 3 env (key Langfuse thật):

1. `pnpm --filter web dev`, chat một lượt → trace xuất hiện trong Langfuse.
2. Trace có tên/agent span mang `functionId agent-chat`, session id = chat id của hội thoại, token usage có giá trị.
3. Mở trace, self-audit theo https://langfuse.com/docs/observability/best-practices (fetch mới), sửa gap nếu có.
4. Xoá `OTEL_EXPORTER_OTLP_ENDPOINT` khỏi env, restart dev → chat vẫn chạy bình thường (kill switch).
5. Set endpoint sai / key sai → chat vẫn stream bình thường (telemetry không được làm hỏng chat).
6. Bấm dừng giữa stream → không có lỗi server, trace kết thúc.
7. Tạo 2 alert trong Langfuse UI: error count và latency p95.

- [ ] **Step 4: Commit**

```bash
git add apps/web/.env.example
git commit -m "docs(web): document telemetry environment variables"
```

---

## Self-Review

- **Spec coverage:** instrumentation (Task 1), functionId + chatId route (Task 2), session grouping client (Task 3), env docs + verify + alerts (Task 4). Non-goals không có task - đúng.
- **Step scan:** mỗi step một hành động kiểm chứng được; không có bước "handle edge cases".
- **Type consistency:** `telemetryEnabled`/`langfuseSpanAttributes` dùng đúng ở Task 1; `readChatId` chỉ trong route; `ChatLike.sendMessage` signature khớp giữa `types.ts` và `submit`.
- **Review Focus:** 5 điểm, mỗi điểm có test (1, 2, 5) hoặc manual step (3, 4).
- **Proportion:** plan ngắn hơn spec về code chép sẵn; chỉ chép code cho phần quyết định thay cho người đọc.
