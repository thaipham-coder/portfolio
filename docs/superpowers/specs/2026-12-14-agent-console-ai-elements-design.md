# Thiết kế: Refactor Agent console theo shadcn AI Elements

Ngày: 2026-12-14 · Trạng thái: đã duyệt (bản sửa sau reviewer) và đã implement · Hướng đã chọn: **A (refactor tại chỗ)**

## 1. Ý định và lý do

Agent console hiện là bề mặt tương tác chính của website agent-only (`HANDOFF.md` mục 9), nhưng phần hiển thị được **tự dựng**: `<p data-slot="bubble">` cho tin nhắn, `ActivityTimeline` cho tiến độ lệnh/tool, `<Input>` + `<Button>` cho ô nhập. Người dùng yêu cầu thay bằng các pattern [shadcn AI Elements](https://ui.shadcn.com/docs/ai-elements) và dùng cả `motion`/`streamdown` như ví dụ docs.

Bảng đối chiếu hiện tại → chuẩn:

| Hiện tại | Chuẩn AI Elements tương ứng |
|---|---|
| `agent-console.tsx:178-192` tự dựng bubble bằng `<p data-slot="bubble">` | `Chat` → `MessageScroller` + `Message`/`Bubble` |
| `agent-console.tsx:357` dùng `ScrollArea`, hai `<ol>` tách riêng | Một thread duy nhất trong `MessageScrollerContent`, mỗi turn là `MessageScrollerItem(messageId, scrollAnchor)` |
| `agent-console.tsx:385-411` dùng `Field`/`Input`/`Button` | `PromptInput` → `InputGroup`/`InputGroupTextarea`/`InputGroupButton` |
| `activity-timeline.tsx` tự dựng chấm + `<pre>` | `Tool`/`Task` → `Trace`/`TraceCollapsible`/`CodeBlock` |
| Chưa có markdown, chưa có animation | `Streamdown` + `CodeBlock` cho reply; `motion/react` + `MESSAGE_ANIMATIONS` cho item |
| Tool part map qua `toolPartEvent` | `Tool` map state → `status`/tiêu đề; approval → `Item` outside `Trace` |
| Nút nổi tự thêm `aria-haspopup`/`aria-expanded` vào `Button` | `SheetTrigger render={<Button .../>}` để Base UI sở hữu ARIA |

Repo đang dùng `ai@7.1.5` + `@ai-sdk/react@4.0.201` — **khớp đúng** phiên bản docs nhắm tới. Docs dùng ví dụ `base-rhea`; repo dùng `base-nova` (`components.json`). Component sinh ra bằng CLI của repo là `base-nova`; khi triển khai đọc file `.tsx` thật và bám export của nó, không bám máy móc vào class name trong ví dụ.

### Quyết định cho 3 câu hỏi của reviewer (chọn theo chuẩn được khuyến nghị)

1. **Một thread duy nhất, trộn theo thứ tự xuất hiện.** Tin model và lệnh `/...` nằm chung `MessageScrollerContent`, mỗi cái là một `MessageScrollerItem` với id chuỗi ổn định (`chat:<message.id>` / `cmd:<n>`). `scrollAnchor` đặt trên **mọi lượt của người** (tin `role: "user"` và lệnh gõ tay), đúng định nghĩa "person's message is the scroll anchor" của docs. `/clear` xóa toàn thread qua `setMessages([])` — khớp chiều reset của docs. Không giữ hai `<ol>` song song.
2. **Approval render đúng pattern Confirmation**: `approval-requested` là `Item` nằm **ngoài** `Trace`, `approval-responded`/`output-denied` là `TraceLine`. Không đặt nút Approve/Deny trùng với `AlertDialog` hiện có — xem 5.3 để biết lý do và hướng nâng cấp sau.
3. **Assistant text dùng text thuần qua Streamdown** (docs `Message`/`Chat` chỉ dùng `Bubble` cho lượt user). Fenced code đi qua `CodeBlock`. Test bubble được viết lại với tin nhắn `role: "user"`.

## 2. Mục tiêu / không mục tiêu / anti-goal

### Mục tiêu
- Thay bubble, hai danh sách cuộn, ô nhập và timeline tự dựng bằng pattern AI Elements.
- Thêm component nền tảng còn thiếu vào `packages/ui` đúng `CONTRIBUTING.md`; pattern compose nằm trong `apps/web`.
- Giữ nguyên bridge: lệnh `/...`, `POST /api/agent-chat`, `onToolCall`/`addToolOutput`, policy `allow|confirm|deny`, xác nhận đặt lịch, WebMCP, phím tắt `Ctrl/Cmd+Shift+A`, `/help`, `/clear`.
- Dùng `motion/react` và `streamdown` cho animation và markdown theo ví dụ docs.

### Không mục tiêu
- Không đổi parser, policy, primitive, route API, provider model, credentials hay cấu hình deploy.
- Không nâng `ai`, `@ai-sdk/react`, Next.js, React, Tailwind, pnpm.
- Không publish lại package hay đổi version `packages/ui`.
- Không áp dụng mọi pattern: bỏ `Checkpoint`, `Context`, `File Tree`, `Inline Citation`, `Model Selector`, `Sources`, `Stack Trace`, `Subagent`, `Suggestion`, `Test Results`, `Terminal`, `ChainOfThought` — console không có dữ liệu cho các pattern này.
- Không đổi cơ chế gating của `/api/agent-chat`; không bật `OPENROUTER_API_KEY`.

### Anti-goal
- Giữ song song rendering tự dựng với pattern AI Elements.
- Để hai bề mặt duyệt (Item nút Approve/Deny **và** AlertDialog) cùng active cho một hành động.
- Đưa `@ui-sdk/*` vào `packages/ui` (`tests/constraints.test.ts` chặn).
- Tự thêm `role`/`aria-*` vào part của Base UI.

## 3. Ràng buộc
- `packages/ui`: style `base-nova`, Base UI `^1.9.0`, React 19, Tailwind v4 CSS-first (không tạo `tailwind.config.*`). `apps/web` import subpath `@thaipham-coder/ui/components/<tên>`, không import root `dist`.
- Chạy `shadcn add` từ `apps/web` để CLI đọc `apps/web/components.json`; alias `ui` trỏ vào `@thaipham-coder/ui/components` nên file sinh ra nằm ở `packages/ui/src/components/`.
- Sau khi sinh: sửa import `cn` về `@thaipham-coder/ui/lib/utils`, giữ self-reference, thêm dependency thật vào `packages/ui/package.json` rồi `pnpm install`, export trong `src/index.ts` theo alphabet với đuôi `.js`.
- Dependency **mới chỉ vào `apps/web`**: `motion` và `streamdown`. `packages/ui` vẫn là design system thuần, không cần hai package này. Kiểm tra cấu hình CSS cho Streamdown (`@source` tới `node_modules/streamdown/dist/*.js` trong `packages/ui/src/styles/globals.css` nếu component/style của nó không được Tailwind quét) — chi tiết để lại cho người triển khai, nhưng phải kiểm chứng bằng build.
- `ChatLike` (type dùng cả trong test) bổ sung `setMessages(messages: ChatMessageLike[]): void` để `/clear`/reset xóa được thread; fake chat trong test cập nhật theo.
- `ai@7` yêu cầu Node >= 22. pnpm 9.15.9.
- Kiểm chứng cuối: `pnpm --filter @thaipham-coder/ui test`, `pnpm --filter web test`, `pnpm turbo run lint typecheck test build`.
- Làm việc trên branch mới từ `main` (hiện tree sạch).

## 4. Các hướng đã cân nhắc

| Hướng | Mô tả | Đánh giá |
|---|---|---|
| **A (chọn)** | Thêm component nền tảng vào `packages/ui`; compose pattern AI Elements trong `apps/web`; refactor `agent-console.tsx` tại chỗ | Đúng quy ước design system, tái dùng được, giữ nguyên bridge. Hướng người dùng chốt. |
| B | Copy component nền tảng thẳng vào `apps/web`, không đụng `packages/ui` | Trùng component, lệch `CONTRIBUTING.md`, `components.json` vốn trỏ alias `ui` sang package. Loại. |
| C | Làm phân kỳ (chat/input → activity → approval/docs) | Không phải hướng rival mà là **trình tự triển khai của A**. Chọn để giảm rủi ro. |
| D | Rewrite từ chatbot template shadcn | Quá rộng, nguy cơ mất agent bridge đặc thù (policy/WebMCP/booking). Loại. |

## 5. Thiết kế chi tiết

### 5.1 Component nền tảng cần thêm vào `packages/ui`
Chạy từ `apps/web`:

```
pnpm dlx shadcn@latest add message-scroller message bubble input-group attachment trace code-block tooltip empty item collapsible dropdown-menu -y
```

Danh sách lấy từ mục Installation của `Chat`, `Message`, `PromptInput`, `Tool`, `Reasoning`, `Confirmation`. `collapsible` là dependency của `trace`. Áp đúng 4 bước sửa của `CONTRIBUTING.md`. Nếu CLI báo cần nâng `@base-ui/react`, chỉ nâng trong `packages/ui` và ghi rõ vào plan.

### 5.2 Pattern compose trong `apps/web`
Đặt tại `apps/web/src/components/agent/` (cạnh `src/agent/`); mỗi file là một pattern copy-vào-code theo docs:

- `chat-view.tsx` — `MessageScrollerProvider autoScroll` → `MessageScroller` → `MessageScrollerViewport` → `MessageScrollerContent` → `MessageScrollerItem(messageId, scrollAnchor)` → `Message`/`MessageContent`. Dùng `Empty` khi thread rỗng.
  - **Một thread, trộn theo thứ tự xuất hiện**: kiểu `ThreadItem = { kind: 'chat'; id: \`chat:${message.id}\`; message } | { kind: 'command'; id: \`cmd:${n}\`; command; events }`, lưu trong state `thread`, append khi lệnh chạy và khi xuất hiện message model mới (dùng `Set` id đã thấy trong effect). Tin user và lệnh gõ tay đều nhận `scrollAnchor`; tin assistant thì không. `/clear` gọi `setThread([])` + `activeChat.setMessages([])`.
  - Dùng `motion.create(MessageScrollerItem)` và `MESSAGE_ANIMATIONS['slide-up'].variants` từ `apps/web/src/lib/message-animations.ts`; tôn trọng `useReducedMotion()` như docs.
- `markdown.tsx` — wrapper `Streamdown`, fenced code block đi qua `CodeBlock`/`CodeBlockContent` của `packages/ui`. Assistant text render qua wrapper này (không dùng `Bubble`).
- `prompt-input.tsx` — `InputGroup` + `InputGroupTextarea` + `InputGroupAddon align="block-end"` + `InputGroupButton type="submit"`. Enter gửi, Shift+Enter xuống dòng. Không đính kèm file/model selector ở đợt này.
- `tool-line.tsx` — map `ToolPartLike.state` sang `TraceLine`/`TraceCollapsible` + `CodeBlock`: `input-streaming`/`input-available` → running, `output-available` → "Ran", `output-error` → error, `output-denied` → "Denied". Giữ các hàm thuần `src/agent/model/tool-activity.ts` làm nguồn nhãn (tests pin chúng). `approval-requested` render thành `Item` ngoài `Trace`; `approval-responded`/`output-denied` thành `TraceLine` với nhãn tiếng Việt của `toolPartEvent`.
- `reasoning-line.tsx` — `part.type === 'reasoning'` → `TraceCollapsible` (mở khi streaming, đóng khi xong, lựa chọn của người dùng được ưu tiên).
- `task-line.tsx` — stage lệnh `/...` (`collecting`, `preparing`, `rendering`, `done`, `error`) thành `TraceLine` trong cùng `Trace`, để log lệnh và tool call dùng chung ngôn ngữ thị giác.

`AgentConsole` giữ vai trò shell: nút nổi, `Sheet`, form, keyboard shortcut, `runCommand`, `handleToolCall`, `useChat`. Nút nổi đổi thành `SheetTrigger render={<Button .../>}` để Base UI sở hữu `aria-haspopup`/`aria-expanded`; bỏ `<Field aria-label="Console lenh">`. `useChat` giữ `onToolCall` và `addToolOutput` như hiện tại.

### 5.3 Xác nhận (ngoại lệ có chủ đích)
Luồng duyệt hiện tại đi qua `requestConfirmation` → `ConfirmProvider` (`AlertDialog`), được policy và test `book_submit` phụ thuộc. Chuyển sang `addToolApprovalResponse` + `needsApproval` của AI SDK đòi hỏi đổi tool config và sẽ tạo **hai lần duyệt** cho cùng một lệnh (một lần Item, một lần AlertDialog qua policy) — vi phạm anti-goal. Quyết định: giữ `AlertDialog` làm gate duy nhất; `Item` ở 5.2 chỉ hiển thị trạng thái chờ/kết quả, **không có nút Approve/Deny**. Ghi chú trong README: nếu sau này bỏ `AlertDialog` cho path model, thay bằng `addToolApprovalResponse` + `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses` và bật `needsApproval` trên tool. Đây là điểm không dùng trọn vẹn pattern Confirmation và được ghi rõ.

### 5.4 Tests
- `apps/web/tests/agent-console.test.tsx`: helper `submit()` nhắm tới `InputGroupTextarea` (native `change`, không còn `onValueChange`), giữ `aria-label` ổn định.
- Test `/clear` giờ assert cả thread đã sạch (kể cả tin model); cập nhật fake chat với `setMessages`.
- Test bubble cũ (dùng message assistant) đổi thành assert nội dung qua `Streamdown` + `Trace`; thêm test riêng với `role: "user"` để assert `Bubble` thật (`data-slot` do component sinh ra).
- Giữ nguyên test parser/policy/primitives/`tool-activity`; thêm test cho `scrollAnchor` trên cả tin user và lệnh gõ tay, và mapping state → `Trace` status.
- Xóa `apps/web/src/components/activity-timeline.tsx` sau khi chắc không còn import (grep hiện tại: chỉ `agent-console.tsx`).

### 5.5 Tài liệu
Cập nhật `HANDOFF.md` mục 9 và `apps/web/src/agent/README.md`: bề mặt mới (một thread, Chat/Message/PromptInput/Trace/Confirmation Item), `/clear` xóa cả thread, dependency `motion`/`streamdown`, và ngoại lệ AlertDialog ở 5.3.

## 6. Trình tự triển khai (phân kỳ của hướng A)

1. **Phase 0 — rà soát**: chốt bảng đối chiếu (mục 1), đọc `.tsx` thật sau khi sinh component để xác nhận export và class name.
2. **Phase 1 — nền tảng**: thêm component vào `packages/ui`, sửa import/dependency/export; cài `motion` + `streamdown` ở `apps/web`; kiểm tra CSS của Streamdown; chạy `pnpm --filter @thaipham-coder/ui test typecheck build`.
3. **Phase 2 — thread & input**: thêm `chat-view.tsx`, `markdown.tsx`, `message-animations.ts`, `prompt-input.tsx`; đổi `agent-console.tsx` sang một thread; `SheetTrigger`; chạy `pnpm --filter web test typecheck`.
4. **Phase 3 — activity & approval**: thêm `tool-line.tsx`, `reasoning-line.tsx`, `task-line.tsx`; thay `ActivityTimeline`; chạy lại test web.
5. **Phase 4 — hoàn tất**: cập nhật docs, chạy `pnpm turbo run lint typecheck test build`, kiểm tra `git status`.

## 7. Phần để lại cho người triển khai

- Cờ CLI chính xác và cách sửa output sinh ra (import `cn`, self-reference) — bám `CONTRIBUTING.md`.
- Nội dung `MESSAGE_ANIMATIONS` và class Tailwind tinh chỉnh cho khung `Sheet` hẹp (docs dùng `h-200`/`p-8`).
- Chi tiết cấu hình `@source` cho Streamdown trong `globals.css` — phải kiểm chứng bằng build.
- Tên `aria-label` mới và chi tiết test case, miễn giữ được query bằng role/label.
- Kiểm tra component sinh ra có export đúng tên part (`MessageScrollerItem`, `TraceCollapsible`,...) hay không; nếu khác dùng tên thật từ file và báo lại trong tổng kết.
