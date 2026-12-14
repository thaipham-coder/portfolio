# In-thread Agent Status Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hiển thị trạng thái agent ngay trong thread (StatusRow dùng mascot `Mark`) và bỏ dòng status dưới khung nhập, thay vào đó giữ nút Dừng/Gửi.

**Architecture:** `ChatView` nhận `busy` và suy ra một StatusRow ở cuối thread từ `items` (tool đang chạy > text đang stream > mặc định). `AgentConsole` truyền `busy` xuống; `AgentPromptInput` bỏ text status. Không thêm dependency, không đổi dữ liệu/agent.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind v4, shadcn/Base UI (`packages/ui`), motion, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-in-thread-agent-status-design.md`

## Global Constraints

- Một `AgentConsoleProvider` duy nhất; thread không reset khi đổi mode.
- Import `packages/ui` qua subpath, không qua barrel gốc.
- Palette monochrome tạm thời; chỉ dùng semantic token, không hardcode màu.
- Không email/phone trên site.
- Không thêm dependency; không đổi model/tool/policy.
- `Mark` đã tôn trọng `prefers-reduced-motion`; không thêm animation mới.
- CI: `pnpm turbo run lint typecheck test build` từ `C:\Users\hongthai\portfolio\portfolio` (hoặc worktree tương ứng).

## Review Focus

Năm kiểu lỗi dễ xảy ra, mỗi dòng có test ở task tương ứng:

1. **Row hiện cả khi agent rảnh** → test `không busy: không có status row`. (Task 1)
2. **Ưu tiên sai khi vừa có tool vừa có text** → test priority. (Task 1)
3. **Row thiếu `role="status"`** (screen reader không nghe) → assert role ở case đầu. (Task 1)
4. **Thread rỗng ở trạng thái chờ vẫn phải hiện welcome, không phải row** → integration test. (Task 2)
5. **Text status cũ còn sót dưới khung nhập** → assert form không chứa text. (Task 2)

---

### Task 1: StatusRow trong `ChatView`

**Files:**
- Modify: `apps/web/src/components/agent/chat-view.tsx`
- Create: `apps/web/tests/agent-status-row.test.tsx`

**Interfaces:**
- Consumes: `Mark`, `MarkState` từ `./mark`; `Message`, `MessageContent`; `ThreadItem`, `ChatPartLike`, `ChatMessageLike`.
- Produces: `ChatView({ items, emptyLabel, onFollowUp, busy }: { busy?: boolean })` và helper nội bộ `statusFor(items: readonly ThreadItem[], busy: boolean): { label: string; state: MarkState } | null`.

- [ ] **Step 1: Viết test fail trước**

Tạo `apps/web/tests/agent-status-row.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChatView } from '@/components/agent/chat-view';
import type { ChatPartLike, ThreadItem } from '@/components/agent/types';

afterEach(cleanup);

function thread(parts: ChatPartLike[]): ThreadItem[] {
  return [{ kind: 'chat', id: 'chat:1', message: { id: '1', role: 'assistant', parts } }];
}

it('busy mà chưa có part: Đang suy nghĩ', () => {
  render(<ChatView items={thread([])} emptyLabel="trống" busy />);
  expect(screen.getByRole('status').textContent).toContain('Đang suy nghĩ');
});

it('text đang stream: Đang viết', () => {
  render(
    <ChatView items={thread([{ type: 'text', state: 'streaming', text: 'Xin chào' }])} emptyLabel="trống" busy />,
  );
  expect(screen.getByRole('status').textContent).toContain('Đang viết');
});

it('tool đang chạy: Đang chạy', () => {
  render(
    <ChatView items={thread([{ type: 'tool-go', state: 'input-available' }])} emptyLabel="trống" busy />,
  );
  expect(screen.getByText('Đang chạy…')).toBeTruthy();
});

it('tool đang chạy ưu tiên hơn text đang stream', () => {
  render(
    <ChatView
      items={thread([
        { type: 'text', state: 'streaming', text: 'Xin chào' },
        { type: 'tool-go', state: 'input-available' },
      ])}
      emptyLabel="trống"
      busy
    />,
  );
  expect(screen.getByText('Đang chạy…')).toBeTruthy();
  expect(screen.queryByText('Đang viết…')).toBeNull();
});

it('không busy: không có status row', () => {
  render(
    <ChatView items={thread([{ type: 'text', state: 'streaming', text: 'Xin chào' }])} emptyLabel="trống" />,
  );
  expect(screen.queryByRole('status')).toBeNull();
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-status-row.test.tsx`
Expected: FAIL vì `ChatView` chưa nhận `busy` và chưa render `role="status"`.

- [ ] **Step 3: Implement trong `chat-view.tsx`**

Thêm helper (giữ `isStreaming` hiện có):

```tsx
const RUNNING_TOOL_STATES = new Set(['input-streaming', 'input-available']);

/** Label + mascot state for the in-thread status row; null when idle. */
function statusFor(
  items: readonly ThreadItem[],
  busy: boolean,
): { label: string; state: MarkState } | null {
  if (!busy) return null;
  let hasRunningTool = false;
  let hasStreamingText = false;
  for (const item of items) {
    if (item.kind !== 'chat') continue;
    for (const part of item.message.parts) {
      if (part.type.startsWith('tool-') && part.state && RUNNING_TOOL_STATES.has(part.state)) {
        hasRunningTool = true;
      }
      if (part.type === 'text' && part.state === 'streaming' && part.text) {
        hasStreamingText = true;
      }
    }
  }
  if (hasRunningTool) return { label: 'Đang chạy…', state: 'thinking' };
  if (hasStreamingText) return { label: 'Đang viết…', state: 'writing' };
  return { label: 'Đang suy nghĩ…', state: 'thinking' };
}
```

Trong `ChatView`, nhận `busy = false`, tính `const status = statusFor(items, busy);`, và render sau `items.map(...)` (bên trong `MessageScrollerContent`):

```tsx
{status ? (
  <Message align="start">
    <MessageContent>
      <div role="status" className="flex items-center gap-2 text-muted-foreground">
        <Mark state={status.state} className="size-5" />
        <span>{status.label}</span>
      </div>
    </MessageContent>
  </Message>
) : null}
```

Thêm `import { Mark, type MarkState } from './mark';`.

- [ ] **Step 4: Chạy lại test**

Run: `pnpm --filter web test -- tests/agent-status-row.test.tsx`
Expected: PASS (5 test).

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/agent/chat-view.tsx apps/web/tests/agent-status-row.test.tsx
git commit -m "feat(web): show agent status inside the thread"
```

---

### Task 2: Bỏ status khỏi khung nhập + nối `busy`

**Files:**
- Modify: `apps/web/src/components/agent-console.tsx`
- Modify: `apps/web/src/components/agent/prompt-input.tsx`
- Modify: `apps/web/tests/agent-prompt-input.test.tsx`
- Modify: `apps/web/tests/agent-console.test.tsx`

**Interfaces:**
- Consumes: `ChatView` với prop `busy` (Task 1); `busy` từ `useAgentConsole()`.
- Produces: `AgentPromptInput` không còn render text status; `AgentConsole` truyền `busy` xuống `ChatView`.

- [ ] **Step 1: Cập nhật test (fail trước)**

Trong `apps/web/tests/agent-prompt-input.test.tsx`: bỏ mọi assert text `Model đang trả lời`, giữ assert nút `Dừng` xuất hiện khi `busy` + `onStop`.

Trong `apps/web/tests/agent-console.test.tsx` thêm:

```tsx
it('status của model hiện trong thread, không dưới khung nhập', () => {
  const chat = fakeChat({
    messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Xin chào' }] }],
    status: 'submitted',
  });
  renderConsole(<AgentConsole />, { chat });
  const form = screen.getByRole('form', { name: 'Console lệnh' });
  expect(form.textContent).not.toContain('Đang suy nghĩ');
  expect(screen.getByRole('status').textContent).toContain('Đang suy nghĩ');
});

it('thread rỗng ở trạng thái chờ vẫn hiện welcome', () => {
  const chat = fakeChat({ status: 'submitted' });
  renderConsole(<AgentConsole />, { chat });
  expect(screen.getByLabelText('Lệnh')).toBeTruthy();
  expect(screen.queryByRole('status')).toBeNull();
});
```

(`fakeChat` của file nhận `Partial<ChatLike>`; nếu chưa có, truyền object đầy đủ như các test hiện tại.)

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-prompt-input.test.tsx tests/agent-console.test.tsx`
Expected: FAIL ở case status trong thread (ChatView chưa nhận busy) và assert form cũ (text vẫn còn).

- [ ] **Step 3: Implement**

- `agent-console.tsx`: `<ChatView ... busy={busy} />` (lấy `busy` từ store đã có).
- `prompt-input.tsx`: xóa dòng `{busy ? <InputGroupText className="text-xs">Model đang trả lời...</InputGroupText> : null}`. Giữ nguyên nút Dừng (`busy && onStop`) và nút Gửi.
- Nếu `InputGroupText` không còn dùng trong file, bỏ import đó.

- [ ] **Step 4: Chạy lại test + toàn bộ suite web**

Run: `pnpm --filter web test -- tests/agent-prompt-input.test.tsx tests/agent-console.test.tsx tests/agent-status-row.test.tsx`
Expected: PASS.
Run: `pnpm --filter web test`
Expected: PASS toàn bộ.
Run: `pnpm --filter web lint` và `pnpm --filter web typecheck`
Expected: sạch.

- [ ] **Step 5: Commit**

```bash
git add apps/web
git commit -m "refactor(web): drop input status line in favour of thread status"
```
