# Agent console theo shadcn AI Elements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay phần hiển thị tự dựng của Agent console bằng các pattern AI Elements của shadcn, giữ nguyên bridge (parser/policy/tool calls/WebMCP).

**Architecture:** Các component nền tảng shadcn (`message-scroller`, `message`, `bubble`, `input-group`, `trace`, `code-block`, `item`...) được sinh vào `packages/ui` qua CLI; phần compose pattern nằm ở `apps/web/src/components/agent/`; `AgentConsole` chỉ là shell giữ state thread, `useChat`, lệnh `/...` và xác nhận. Một thread duy nhất chứa cả lượt model và lệnh gõ tay, render qua `MessageScroller`.

**Tech Stack:** Next.js 16.5.1, React 19.3.1, TypeScript, pnpm 9.15.9 workspaces, Tailwind v4 CSS-first, Base UI 1.9, shadcn style `base-nova`, `ai@7.1.5` + `@ai-sdk/react@4.0.201`, `motion`, `streamdown`, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-agent-console-ai-elements-design.md` (đã duyệt)

## Global Constraints

- Chạy mọi lệnh từ monorepo root `C:\Users\hongthai\portfolio\portfolio`, trừ lệnh `shadcn add` phải chạy từ `apps/web`.
- `ai` **7.1.5**, `@ai-sdk/react` **4.0.201**, `@openrouter/ai-sdk-provider` **3.1.0** — không nâng. Next **16.5.1**, React **19.3.1**, Tailwind **4.3.3**, pnpm **9.15.9**, Node **>= 22**.
- `packages/ui`: style `base-nova`, `@base-ui/react` `^1.9.0`, **không** tạo `tailwind.config.*`, **không** import/khai báo `@ui-sdk/*`.
- `apps/web` import component qua subpath `@thaipham-coder/ui/components/<tên>` và `@thaipham-coder/ui/lib/utils`; **không** import từ root `@thaipham-coder/ui`.
- Sau khi sinh component: sửa import `cn`, giữ self-reference, thêm dependency thật vào `packages/ui/package.json`, export trong `src/index.ts` theo alphabet với đuôi `.js`.
- `motion` và `streamdown` chỉ vào `apps/web/package.json`; `packages/ui` không phụ thuộc hai package này.
- Ngôn ngữ UI/test là tiếng Việt như hiện tại. Nhãn `aria-label="Lệnh"` và role form `"Console lệnh"` phải giữ nguyên để test cũ tiếp tục dùng được.
- Mỗi task commit riêng. Trước khi commit: `git -C C:\Users\hongthai\portfolio status --short`. Làm việc trên branch mới từ `main` đang sạch.
- Mỗi task chạy đúng lệnh kiểm chứng ghi trong task đó; Task 6 chạy `pnpm turbo run lint typecheck test build` cho toàn monorepo.

## Review Focus

- `/clear` phải xóa **cả** tin nhắn model lẫn log lệnh; nếu chỉ xóa log, người dùng thấy hội thoại cũ quay lại → test ở Task 4.
- Tool part client-side `input-available` phải hiện "đang chạy" cho tới khi `addToolOutput` được gọi; nếu map nhầm thành failed, tool call hợp lệ bị báo lỗi → test ở Task 5.
- `approval-requested` không được có nút Approve/Deny trùng với `AlertDialog`; nếu có, một hành động bị duyệt qua hai UI → test ở Task 5.
- Thread rỗng phải hiển thị `Empty` đúng một lần, không để vùng cuộn trống hoặc hai empty state → test ở Task 4.
- Reply có fenced code phải đi qua `CodeBlock`; nếu Streamdown render thô, code mất copy/line numbers → test ở Task 2.

---

### Task 1: Component nền tảng shadcn trong `packages/ui`

**Files:**
- Modify (do CLI sinh): `packages/ui/src/components/{message-scroller,message,bubble,input-group,attachment,trace,code-block,tooltip,empty,item,collapsible,dropdown-menu}.tsx`
- Modify: `packages/ui/src/index.ts`, `packages/ui/package.json`, `pnpm-lock.yaml`
- Test: `packages/ui/tests/ui.test.tsx`

**Interfaces:**
- Consumes: không có.
- Produces (tên export có thể hiệu chỉnh theo file `.tsx` thực tế sau khi sinh; phải báo lại nếu khác): `MessageScrollerProvider`, `MessageScroller`, `MessageScrollerViewport`, `MessageScrollerContent`, `MessageScrollerItem`, `MessageScrollerButton`, `Message`, `MessageContent`, `Bubble`, `BubbleContent`, `InputGroup`, `InputGroupAddon`, `InputGroupButton`, `InputGroupTextarea`, `Trace`, `TraceCollapsible`, `TraceCollapsibleTrigger`, `TraceCollapsibleContent`, `TraceLine`, `TraceIcon`, `TraceTitle`, `CodeBlock`, `CodeBlockContent`, `Item`, `ItemMedia`, `ItemContent`, `ItemTitle`, `ItemDescription`, `ItemActions`, `Empty`, `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`. Các task sau import từ `@thaipham-coder/ui/components/<tên>`.

- [ ] **Step 1: Viết test fail cho export mới**

Trong `packages/ui/tests/ui.test.tsx`, thêm:

```tsx
import {
  Bubble, BubbleContent, CodeBlock, CodeBlockContent, InputGroup,
  InputGroupTextarea, Item, Message, MessageScrollerProvider, Trace, TraceLine,
} from '../src';

it('exports the AI Elements building blocks', () => {
  const html = renderToStaticMarkup(
    <MessageScrollerProvider>
      <Message><MessageContent><Bubble><BubbleContent>Hello</BubbleContent></Bubble></MessageContent></Message>
      <InputGroup><InputGroupTextarea defaultValue="cmd" /></InputGroup>
      <Trace><TraceLine>Running</TraceLine></Trace>
      <CodeBlock><CodeBlockContent>const x = 1</CodeBlockContent></CodeBlock>
      <Item><ItemTitle>Approve?</ItemTitle></Item>
    </MessageScrollerProvider>,
  );
  expect(html).toContain('Hello');
  expect(html).toContain('cmd');
  expect(html).toContain('Running');
  expect(html).toContain('const x = 1');
  expect(html).toContain('Approve?');
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter @thaipham-coder/ui test -- -t "AI Elements building blocks"`
Expected: FAIL do module/export không tồn tại.

- [ ] **Step 3: Sinh component bằng shadcn CLI**

Từ `apps/web`, chạy:

```powershell
pnpm dlx shadcn@latest add message-scroller message bubble input-group attachment trace code-block tooltip empty item collapsible dropdown-menu -y
```

Nếu CLI báo cần nâng `@base-ui/react`, chỉ nâng trong `packages/ui/package.json`.

- [ ] **Step 4: Áp quy ước repo cho component vừa sinh**

Sửa import `cn` thành `@thaipham-coder/ui/lib/utils`; giữ self-reference dạng `@thaipham-coder/ui/components/...`; thêm dependency thật vào `packages/ui/package.json`; export mọi component/type mới trong `src/index.ts` theo alphabet, import có đuôi `.js`; chạy `pnpm install`. Nếu tên part khác ví dụ docs, cập nhật test ở Step 1 theo tên thật và ghi chú vào tổng kết.

- [ ] **Step 5: Chạy test và build package**

Run: `pnpm --filter @thaipham-coder/ui test` rồi `pnpm --filter @thaipham-coder/ui typecheck`
Expected: PASS cả hai.

Run: `pnpm --filter @thaipham-coder/ui build`
Expected: PASS (`scripts/rewrite-dist-imports.mjs` không lỗi).

- [ ] **Step 6: Commit**

```powershell
git add packages/ui pnpm-lock.yaml
git commit -m "feat(ui): add shadcn AI Elements building blocks"
```

---

### Task 2: Markdown (Streamdown) và animation config

**Files:**
- Create: `apps/web/src/components/agent/markdown.tsx`, `apps/web/src/lib/message-animations.ts`
- Modify: `apps/web/package.json`, `pnpm-lock.yaml`, `packages/ui/src/styles/globals.css` (chỉ nếu build báo thiếu class)
- Test: `apps/web/tests/agent-markdown.test.tsx`

**Interfaces:**
- Consumes: `CodeBlock`, `CodeBlockContent` từ Task 1.
- Produces: `Markdown({ children }: { children: string }): JSX.Element`; `MESSAGE_ANIMATIONS['slide-up'].variants` (dùng bởi Task 4).

- [ ] **Step 1: Viết test fail cho Markdown**

```tsx
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Markdown } from '@/components/agent/markdown';

it('renders text and fenced code through CodeBlock', () => {
  const html = renderToStaticMarkup(<Markdown>{'Hello **world**\n\n```ts\nconst x = 1\n```'}</Markdown>);
  expect(html).toContain('world');
  expect(html).toContain('const x = 1');
  expect(html).toContain('data-slot="code-block"');
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- agent-markdown`
Expected: FAIL do component chưa tồn tại.

- [ ] **Step 3: Cài dependency và implement**

Run: `pnpm --filter web add motion streamdown`

Implement `Markdown` với `Streamdown`, map fenced code sang `CodeBlock`/`CodeBlockContent` từ `@thaipham-coder/ui/components/code-block` (component sinh ra phải có `data-slot="code-block"`; nếu attribute khác, cập nhật assertion trong Step 1 theo file thật). Implement `MESSAGE_ANIMATIONS` với key `slide-up` và field `variants` (`initial`/`animate`) theo ví dụ `Chat` của docs. Nếu Tailwind không quét class của Streamdown, thêm dòng `@source` tới `node_modules/streamdown/dist/*.js` trong `packages/ui/src/styles/globals.css`.

- [ ] **Step 4: Chạy test và typecheck**

Run: `pnpm --filter web test -- agent-markdown` rồi `pnpm --filter web typecheck`
Expected: PASS cả hai.

- [ ] **Step 5: Commit**

```powershell
git add apps/web/package.json apps/web/src/components/agent/markdown.tsx apps/web/src/lib/message-animations.ts packages/ui/src/styles/globals.css pnpm-lock.yaml
git commit -m "feat(web): add streamdown markdown and message animations"
```

---

### Task 3: PromptInput thay form `Field`/`Input`/`Button`

**Files:**
- Create: `apps/web/src/components/agent/prompt-input.tsx`
- Test: `apps/web/tests/agent-prompt-input.test.tsx`

**Interfaces:**
- Consumes: `InputGroup`, `InputGroupAddon`, `InputGroupButton`, `InputGroupTextarea` từ Task 1.
- Produces:

```ts
export function AgentPromptInput({
  value,
  onValueChange,
  onSubmit,
  busy,
  error,
  label = 'Lệnh',
}: {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  error?: boolean;
  label?: string;
}): JSX.Element;
```

Form có `aria-label="Console lệnh"`; textarea có `aria-label={label}` (mặc định `"Lệnh"`); submit button `aria-label="Gửi"`; Enter submit, Shift+Enter xuống dòng.

- [ ] **Step 1: Viết test fail**

```tsx
it('reports typed text and submits on form submit', () => {
  const onValueChange = vi.fn();
  const onSubmit = vi.fn();
  render(<AgentPromptInput value="" onValueChange={onValueChange} onSubmit={onSubmit} busy={false} />);
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: '/snapshot' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  expect(onValueChange.mock.calls[0]?.[0]).toBe('/snapshot');
  expect(onSubmit).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- agent-prompt-input`
Expected: FAIL do component chưa tồn tại.

- [ ] **Step 3: Implement `AgentPromptInput`**

Dùng `InputGroupTextarea` với `value` + native `onChange` (không dùng `onValueChange` của `Input`); `InputGroupAddon align="block-end"` chứa `InputGroupButton type="submit"` + text trạng thái khi `busy`/`error`. Không render attachment hay model selector.

- [ ] **Step 4: Chạy test**

Run: `pnpm --filter web test -- agent-prompt-input`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add apps/web/src/components/agent/prompt-input.tsx apps/web/tests/agent-prompt-input.test.tsx
git commit -m "feat(web): add AI Elements prompt input"
```

---

### Task 4: Một thread trong `ChatView` và `/clear` xóa toàn bộ

**Files:**
- Create: `apps/web/src/components/agent/types.ts`, `apps/web/src/components/agent/chat-view.tsx`
- Modify: `apps/web/src/components/agent-console.tsx`, `apps/web/tests/agent-console.test.tsx`

**Interfaces:**
- Consumes: `AgentPromptInput` (Task 3), `Markdown` + `MESSAGE_ANIMATIONS` (Task 2), `MessageScroller*` (Task 1), `ActivityEvent` từ `@/agent/activity`.
- Produces (types chuyển sang `types.ts`, `agent-console.tsx` re-export để test cũ import được):

```ts
export type AgentLike = { snapshot(): unknown; query(input: unknown): Promise<unknown>; act(input: unknown): Promise<unknown> };
export type ChatPartLike = { type: string; state?: string; text?: string; toolCallId?: string; toolName?: string; input?: unknown; output?: unknown; errorText?: string; approval?: { approved?: boolean; reason?: string } };
export type ChatMessageLike = { id: string; role: 'system' | 'user' | 'assistant'; parts: readonly ChatPartLike[] };
export type ChatLike = {
  messages: readonly ChatMessageLike[];
  sendMessage(message: { text: string }): Promise<void> | void;
  addToolOutput(options: { tool: string; toolCallId: string; output: unknown } | { tool: string; toolCallId: string; state: 'output-error'; errorText: string }): void | PromiseLike<void>;
  setMessages(messages: ChatMessageLike[]): void;
  status: string;
};
export type ThreadItem =
  | { kind: 'chat'; id: `chat:${string}`; message: ChatMessageLike }
  | { kind: 'command'; id: `cmd:${number}`; command: string; events: readonly ActivityEvent[] };
export function ChatView({ items, emptyLabel }: { items: readonly ThreadItem[]; emptyLabel: string }): JSX.Element;
```

- [ ] **Step 1: Viết test fail cho `/clear` và thứ tự thread**

Trong `apps/web/tests/agent-console.test.tsx`, cập nhật `fakeChat` thêm `setMessages: vi.fn()`. Thêm:

```tsx
it('/clear xóa cả tin model và log lệnh', async () => {
  const chat = fakeChat({ messages: [{ id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Cũ từ model' }] }] });
  const agent = { snapshot: () => [{ ref: 'c1' }], query: vi.fn(), act: vi.fn() };
  render(<AgentConsole agent={agent} chat={chat} defaultOpen />);
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
  submit('/clear');
  expect(screen.queryByText(/c1/)).toBeNull();
  expect(screen.queryByText('Cũ từ model')).toBeNull();
  expect(chat.setMessages).toHaveBeenCalledWith([]);
});

it('lệnh gõ tay đứng sau tin model trong cùng thread', async () => {
  const chat = fakeChat({ messages: [{ id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Trước' }] }] });
  render(<AgentConsole agent={{ snapshot: () => [{ ref: 'c1' }], query: vi.fn(), act: vi.fn() }} chat={chat} defaultOpen />);
  submit('/snapshot');
  const before = await screen.findByText('Trước');
  const command = await screen.findByText('/snapshot');
  expect(before.compareDocumentPosition(command) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it('thread rỗng chỉ có một empty state', () => {
  render(<AgentConsole defaultOpen />);
  expect(screen.getByText('Chưa có tin nhắn.')).toBeTruthy();
  expect(screen.getAllByText(/Gõ \/help/)).toHaveLength(1);
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- agent-console`
Expected: 3 test mới FAIL; test cũ vẫn dùng helper `submit()` nhưng chưa khớp input mới.

- [ ] **Step 3: Tách type và implement `ChatView`**

Tạo `types.ts` với các type ở Interfaces. `agent-console.tsx`: `export type { ChatPartLike, ChatMessageLike, ChatLike, AgentLike } from './agent/types';`. `ChatView`: bọc `MessageScrollerProvider autoScroll` → `MessageScroller` → `Viewport`/`Content`; mỗi item là `MessageScrollerItem messageId={item.id} scrollAnchor` khi `item.kind === 'command'` hoặc `message.role === 'user'`; user render `Message align="end"` + `Bubble`/`BubbleContent`; assistant render `Message` + `Markdown` + step rows (Task 5 sẽ thêm); `Empty` khi `items.length === 0` với nội dung `"Chưa có tin nhắn."` (khác `SheetDescription` để test đếm được đúng một empty state). Dùng `motion.create(MessageScrollerItem)` và `useReducedMotion()`.

- [ ] **Step 4: Refactor `AgentConsole` sang một thread**

Thay hai `<ol>` bằng `<ChatView items={thread} emptyLabel="Chưa có tin nhắn." />`; thay form bằng `AgentPromptInput`; state `thread` kiểu `ThreadItem[]`; effect append message model mới theo id chưa thấy; `runCommand` push item `cmd:${id}`; `clear` gọi `setThread([])` + `activeChat.setMessages([])`. Thay nút nổi bằng `SheetTrigger render={<Button .../>}` và bỏ `<Field aria-label="Console lenh">`. Giữ nguyên `onToolCall`, `sendAutomaticallyWhen`, shortcut, `/help`.

- [ ] **Step 5: Cập nhật test cũ cho input mới**

Helper `submit()` vẫn dùng `getByLabelText('Lệnh')` + `getByRole('form', { name: 'Console lệnh' })` — giữ nguyên. Test bubble cũ (dùng message assistant) đổi thành chỉ assert text "Xin chào từ model"; bỏ assertion `data-slot="bubble"` và "Hoàn tất" (sẽ được thêm lại ở Task 5 khi có `Trace`). Thêm test riêng với `role: "user"` assert `Bubble` (`data-slot` do component sinh). Cập nhật mọi `fakeChat` thiếu `setMessages`.

- [ ] **Step 6: Chạy test web**

Run: `pnpm --filter web test`
Expected: PASS toàn bộ test web.

Run: `pnpm --filter web typecheck`
Expected: PASS.

- [ ] **Step 7: Commit**

```powershell
git add apps/web/src/components/agent apps/web/src/components/agent-console.tsx apps/web/tests/agent-console.test.tsx
git commit -m "feat(web): render agent console as one AI Elements thread"
```

---

### Task 5: Tool / Reasoning / Task rows bằng `Trace`, bỏ `ActivityTimeline`

**Files:**
- Create: `apps/web/src/components/agent/tool-line.tsx`, `apps/web/src/components/agent/reasoning-line.tsx`, `apps/web/src/components/agent/task-line.tsx`
- Modify: `apps/web/src/components/agent/chat-view.tsx`, `apps/web/tests/agent-console.test.tsx`
- Delete: `apps/web/src/components/activity-timeline.tsx`

**Interfaces:**
- Consumes: `ChatPartLike`, `ActivityEvent` từ Task 4; `toolPartEvent`/`stageFromToolPart` từ `@/agent/model/tool-activity`; `Trace*`, `CodeBlock*`, `Item*` từ Task 1.
- Produces:

```ts
export function ToolLine({ part, streaming }: { part: ChatPartLike; streaming: boolean }): JSX.Element | null;
export function ReasoningLine({ part, streaming }: { part: ChatPartLike; streaming: boolean }): JSX.Element | null;
export function TaskLine({ events }: { events: readonly ActivityEvent[] }): JSX.Element | null;
```

`ToolLine`: `input-streaming`/`input-available` → `TraceLine status="running"` ("Đang chạy ..."); `output-available` → `TraceCollapsible` với `CodeBlockContent` chứa `format(output)`; `output-error` → `status="error"` + `errorText`; `approval-requested` → `Item` **ngoài** `Trace`, nhãn `"Chờ xác nhận"`, **không có nút** Approve/Deny; `approval-responded`/`output-denied` → `TraceLine` với nhãn của `toolPartEvent`. `ReasoningLine`: `TraceCollapsible` mở khi streaming. `TaskLine`: mỗi event là một `TraceLine`.

- [ ] **Step 1: Viết test fail cho 3 failure mode**

```tsx
it('tool part input-available hiện đang chạy, không phải lỗi', () => {
  const { container } = render(<ToolLine part={{ type: 'tool-snapshot', state: 'input-available', input: {} }} streaming />);
  expect(container.textContent).toContain('Đang chạy');
  expect(container.textContent).not.toContain('Lỗi');
});

it('approval-requested là Item, không có nút duyệt trùng AlertDialog', () => {
  render(<ToolLine part={{ type: 'tool-book_submit', state: 'approval-requested', approval: {} }} streaming={false} />);
  expect(screen.getByText('Chờ xác nhận')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^(approve|deny|cho phép|từ chối)$/i })).toBeNull();
});

it('stage của lệnh render thành Trace line', () => {
  const { container } = render(<TaskLine events={[{ stage: 'collecting', label: 'Đang lấy dữ liệu trang...' }]} />);
  expect(container.textContent).toContain('Đang lấy dữ liệu trang...');
});
```

File test mới: `apps/web/tests/agent-trace.test.tsx`.

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- agent-trace`
Expected: FAIL do component chưa tồn tại.

- [ ] **Step 3: Implement 3 pattern file**

Bám Interfaces ở trên. Dùng `cn` từ `@thaipham-coder/ui/lib/utils`. Không tự thêm `aria-*` vào part của Base UI.

- [ ] **Step 4: Wire vào `ChatView` và xóa file cũ**

Trong `chat-view.tsx`: assistant parts `text` → `Markdown`; `reasoning` → `ReasoningLine`; `tool-*` → `ToolLine`; command `events` → `TaskLine`. Xóa `apps/web/src/components/activity-timeline.tsx` sau khi grep xác nhận không còn import. Trong test assistant của `agent-console.test.tsx`, thêm lại `expect(screen.getByText('Hoàn tất')).toBeTruthy()` cho tool part `output-available`.

- [ ] **Step 5: Chạy test web**

Run: `pnpm --filter web test`
Expected: PASS toàn bộ.

- [ ] **Step 6: Commit**

```powershell
git add apps/web/src/components/agent apps/web/tests/agent-trace.test.tsx apps/web/tests/agent-console.test.tsx
git rm apps/web/src/components/activity-timeline.tsx
git commit -m "feat(web): render tool activity with shadcn Trace patterns"
```

---

### Task 6: Cập nhật tài liệu và kiểm chứng toàn monorepo

**Files:**
- Modify: `HANDOFF.md` (mục 9), `apps/web/src/agent/README.md`, `docs/superpowers/specs/2026-12-14-agent-console-ai-elements-design.md` (đánh dấu đã duyệt/đã implement)

**Interfaces:**
- Consumes: kết quả Task 1–5.
- Produces: tài liệu phản ánh bề mặt mới và ngoại lệ approval; tree sạch sau commit cuối.

- [ ] **Step 1: Cập nhật docs**

Trong `HANDOFF.md` mục 9 và `apps/web/src/agent/README.md`: thay mô tả "Card/Badge/ScrollArea/Field/Input/Button" bằng "một thread `MessageScroller` với `Message`/`Bubble`, `PromptInput`, `Trace`/`CodeBlock`, `Confirmation Item`"; ghi `/clear` xóa cả thread; ghi dependency `motion`/`streamdown` và `@source` CSS nếu đã thêm; ghi rõ ngoại lệ: `AlertDialog` vẫn là gate, `Item` không có nút duyệt, và hướng nâng cấp `addToolApprovalResponse`.

- [ ] **Step 2: Kiểm chứng full**

Run: `pnpm turbo run lint typecheck test build`
Expected: PASS tất cả task. Nếu lỗi CSS/Streamdown, quay lại Step 3 Task 2 thêm `@source` rồi chạy lại.

- [ ] **Step 3: Kiểm tra tree và commit**

Run: `git -C C:\Users\hongthai\portfolio status --short`
Expected: sạch (không có file sinh ngoài ý muốn, đặc biệt `apps/web/AGENTS.md` do Next tạo lại — giữ nguyên nếu xuất hiện).

```powershell
git add HANDOFF.md apps/web/src/agent/README.md docs/superpowers/specs/2026-12-14-agent-console-ai-elements-design.md
git commit -m "docs: update agent console AI Elements design notes"
```

---

## Bàn giao cho phiên làm việc mới

Kế hoạch này được triển khai ở một phiên mới, không phải phiên lập kế hoạch. Mở phiên với working directory `C:\Users\hongthai\portfolio\portfolio` (gốc monorepo), rồi gửi prompt sau:

```text
Đọc kỹ C:\Users\hongthai\portfolio\docs\superpowers\specs\2026-12-14-agent-console-ai-elements-design.md và C:\Users\hongthai\portfolio\docs\superpowers\plans\2026-12-14-agent-console-ai-elements.md (đã được chủ dự án duyệt). Dùng superpowers:subagent-driven-development để triển khai từng task theo đúng thứ tự, bắt đầu Task 1. Trước khi viết code: đọc C:\Users\hongthai\portfolio\HANDOFF.md và apps/web/AGENTS.md, tạo branch feature/agent-console-ai-elements từ main (tree đang sạch). Mọi lệnh pnpm chạy từ C:\Users\hongthai\portfolio\portfolio; riêng lệnh shadcn add chạy từ apps/web. Commit riêng sau mỗi task. Không đụng cấu hình deploy/credentials, không nâng phiên bản ai/@ai-sdk/react/Next.
```

Nếu chọn chạy native thay vì subagent-driven, thay cụm `superpowers:subagent-driven-development` bằng `superpowers:executing-plans` trong prompt trên. Trong cả hai trường hợp, phiên mới phải đọc cả spec lẫn plan — plan argues từ spec, không thay thế spec.
