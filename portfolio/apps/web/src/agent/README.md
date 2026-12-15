# Agent bridge

Cầu nối giữa trang web và agent: console gõ lệnh, bridge chạy hành động, policy quyết định có cho phép hay không.

## Console

`AgentConsole` (`components/agent-console.tsx`) là bề mặt console duy nhất, render inline trong agent mode của shell (`components/app-shell.tsx`); phần hiển thị là các pattern AI Elements compose trong `components/agent/` (`ChatView`, `AgentPromptInput`, `Markdown`, `ToolLine`, `ReasoningLine`).

- Agent là một mode của shell, chuyển bằng `ModeSwitch`; console chỉ có một bề mặt inline.
- Ô nhập (`AgentPromptInput`: `InputGroup` + `InputGroupTextarea` + `InputGroupButton`) nhận hai loại dòng: bắt đầu bằng `/` → chạy lệnh cục bộ qua parser; còn lại → gửi cho model qua `POST /api/agent-chat`. Enter gửi, Shift+Enter xuống dòng.
- Một thread duy nhất (`ChatView`) trộn hội thoại model và lệnh gõ tay theo thứ tự xuất hiện: `MessageScroller` → `Message`/`Bubble` cho lượt người, `Markdown` (Streamdown) cho reply assistant, `Trace`/`CodeBlock` cho tool và reasoning, badge + dòng kết quả cho lệnh gõ tay, `Item` cho trạng thái xác nhận (Confirmation).
- `/clear` xóa **cả thread**: `setThread([])` và `activeChat.setMessages([])`; chỉ xóa log sẽ để hội thoại model cũ quay lại.
- `motion` (animation item qua `MESSAGE_ANIMATIONS` ở `src/lib/message-animations.ts`, tôn trọng `useReducedMotion`) và `streamdown` (markdown) là dependency của `apps/web`; `packages/ui/src/styles/globals.css` có `@source` tới `streamdown/dist/*.js` để Tailwind quét style của Streamdown.

## Luồng

```
AgentConsole (components/agent-console.tsx)
  → parseConsoleCommand (console-parser.ts)    # chuỗi → ConsoleCommand, không throw
  → getAgent().act / query / snapshot (agent.ts)
  → allow(step) → classify (policy.ts)          # allow | confirm | deny
  → primitive đã đăng ký (primitives/*)
  → api action → createChange(...)              # @ui-sdk/core
  → onValueChange / onNavigate / onOpenExternal của primitive
  → React state ở component cha (ThemeBridge, SiteNavBridge, ProjectsSection, BookingSection)
  → value/checked/open truyền lại cho primitive
```

- `console-parser.ts` thuần (không DOM, không React): lệnh sai trả `{ kind: "error" }` thay vì throw. Lệnh hỗ trợ: `/snapshot`, `/query <text>`, `/go ...`, `/open ...`, `/act theme|filter|book ...`, `/help`, `/clear`. Bảng lệnh đầy đủ in ra bằng `/help`.
- `/llms.txt` là nguồn nội dung dạng text cho agent.
- `agent.ts` tạo `createAgent` một lần trong browser. Không chạm module scope: `createAgent` phải chạy sau khi mount, không chạy lúc import hay server render.
- `policy.ts` là guardrail trung tâm. `agent.ts` dùng `classify`; WebMCP dùng `webmcpAllow` (chỉ allow).
- Bước `confirm` mở `AlertDialog` qua `requestConfirmation` (`confirm.tsx`). Không có `ConfirmProvider` mount thì mặc định từ chối (`false`). `AlertDialog` vẫn là gate duy nhất: `Item` "Chờ xác nhận" trong thread chỉ hiển thị trạng thái, **không có nút Approve/Deny** (hai bề mặt duyệt song song là anti-goal).
- Approval native của AI SDK: `streamText` khai báo `toolApproval: { book_submit: { type: 'user-approval', reason: 'Gửi đặt lịch cần xác nhận' } }` (`app/api/agent-chat/route.ts`). Part `approval-requested` được `AgentConsoleProvider` theo dõi trong `messages` và mở **cùng** `AlertDialog`; câu trả lời đi lại bằng `addToolApprovalResponse({ id, approved, reason })` (`id` lấy từ `part.approval.id`, không phải `toolCallId`). Console **không chạy tool ở `onToolCall`**: call được giữ lại cho tới khi hết stream (không có approval) hoặc approval native được trả lời, nên approval native là gate **thứ nhất** và policy `confirm` là gate **thứ hai** — từ chối gate thứ hai vẫn chặn được hành động. `sendAutomaticallyWhen` gồm `lastAssistantMessageIsCompleteWithToolCalls` và `lastAssistantMessageIsCompleteWithApprovalResponses` (giữ lại sau approval đã duyệt cho tới khi tool báo output). Vì thế một lượt `book_submit` của model tốn **hai lượt model và hai lần xác nhận liên tiếp** (approval native + policy `confirm`), cùng một `AlertDialog`, không có bề mặt duyệt thứ hai.
- Primitive chỉ đăng ký state + action, không tự dựng bề mặt thao tác bằng chuột: phần tử hiển thị là text/sr-only để giữ a11y (bề mặt chuột thật nằm ở UI của trang: nav, `ModeSwitch`, `ThemeSwitch`, footer). `SiteNavBridge` lo `onNavigate` (cuộn tới section / mở chi tiết tại chỗ) và mở link ngoài cho agent, không dùng router.

### Bảng lệnh

| Lệnh | Tác dụng |
|---|---|
| `/go about\|experience\|projects\|blog\|book\|how-it-works` | cuộn tới section (alias tiếng Việt: `trang-chu`, `kinh-nghiem`, `du-an`, `bai-viet`, `dat-lich`, `huong-dan`) |
| `/go post <slug>` | mở chi tiết bài viết (`blog` + `post:<slug>`) |
| `/go project <slug>` | mở chi tiết dự án (`projects` + `project:<slug>`) |
| `/open github\|notion\|meeting` | mở liên kết ngoài ở tab mới; `meeting` là link cuộc họp của lần đặt lịch gần nhất (chỉ khi đã đặt) |
| `/act theme light\|dark\|system` | đổi giao diện |
| `/act filter <tag>` | lọc dự án |
| `/act book date\|time\|name\|email\|notes ...` | điền bản nháp đặt lịch |
| `/act book open\|close\|reset` | mở/đóng highlight form đặt lịch; `reset` xóa draft, slot và link cuộc họp sau khi đặt xong |
| `/act book submit` | gửi đặt lịch (cần xác nhận) |
| `/snapshot`, `/query <text>` | xem/tìm component trên trang |
| `/help`, `/clear` | danh sách lệnh; `/clear` xóa cả thread (tin model + log lệnh) |
- `resolveSlot` (`src/lib/resolve-slot.ts`) là nguồn duy nhất để khớp `HH:mm` với slot đã tải.

## Hiển thị tool

Không còn state machine hoạt động: nhãn trong thread suy trực tiếp từ state của AI SDK part.

- `describeToolPart` (`model/tool-parts.ts`) là hàm thuần map state gốc của tool part sang `{ label, tone, detail? }`: `input-streaming`/`input-available` → "Đang chạy ...", `output-available` → "Hoàn tất", `output-error` → "Có lỗi xảy ra" kèm `errorText`, các trạng thái approval → "Chờ xác nhận" / "Đã xác nhận" / "Đã từ chối", state lạ → "Đang xử lý".
- `ToolLine` (`components/agent/tool-line.tsx`) render từng tool part thành `Trace` theo `describeToolPart`: `tone` quyết định màu dot (`running`/`success` → primary, `error` → destructive, `muted` → muted-foreground). `input-streaming`/`input-available` là `TraceLine` đang chạy; `output-available` là `TraceCollapsible` + `CodeBlock` chứa output; `output-error` là lỗi kèm detail. `approval-requested` là `Item` nằm **ngoài** `Trace` (không nút duyệt).
- `ReasoningLine` (`components/agent/reasoning-line.tsx`) render part `reasoning` thành `TraceCollapsible`: mở khi đang stream, người dùng thu/mở lại được.

## Policy table

| component | action | decision |
|---|---|---|
| (bất kỳ) | `expect` | allow |
| `theme` | `setValue` | allow |
| `site-nav` | `navigate`, `openExternal` | allow |
| `project-filter` | `setValue`, `clear` | allow |
| `booking` | `open`, `close`, `setDate`, `setTime`, `setName`, `setEmail`, `setNotes`, `reset` | allow |
| `booking-submit` | `submit` | confirm |
| khác | bất kỳ | deny |

Thứ tự áp dụng trong `classify`:

1. `expect` luôn allow (chỉ quan sát, không đổi trang).
2. Step có `confirm` khác rỗng → luôn `confirm`, kể cả khi chưa có luật.
3. Không khớp luật nào → deny.

## Model bridge

Provider: **OpenRouter** (`@openrouter/ai-sdk-provider`). Khi chưa set `OPENROUTER_API_KEY` + `AGENT_MODEL_PROVIDER`, console vẫn dùng được ở chế độ gõ lệnh tay và `/api/agent-chat` trả 503.

- `model/tools.ts` khai báo 8 tool AI SDK: `snapshot`, `query`, `go`, `open`, `theme`, `filter`, `book`, `book_submit`. Tool không có `execute`: server chỉ chuyển tool call về client, console chạy bằng `onToolCall` rồi báo kết quả qua `addToolOutput`.
- `toConsoleCommand(name, input)` đổi tool call thành đúng dòng lệnh console, rồi đi qua cùng `runCommand` như gõ tay:

| tool | lệnh console |
|---|---|
| `snapshot` | `/snapshot` |
| `query { text }` | `/query <text>` |
| `go { destination }` | `/go <section>` hoặc `/go post\|project <slug>` |
| `open { name }` | `/open <name>` |
| `theme { value }` | `/act theme <value>` |
| `filter { tag }` | `/act filter <tag>` |
| `book { action, value? }` | `/act book <action> [value]` |
| `book_submit` | `/act book submit` (vẫn cần xác nhận) |

  `/help` và `/clear` chỉ là lệnh console, không có tool.
- `POST /api/agent-chat` (`app/api/agent-chat/route.ts`) là nửa server: giữ key ở server và stream tool call về console qua `streamText` + `buildSystemPrompt()` (system prompt dựng từ `src/agent/model/system-prompt.ts`, không còn hằng `SYSTEM_PROMPT` trong `model/tools.ts`). `maxDuration` của route là 60 giây (trước là 30): một lần submit có thể cần hai lượt model, approval native rồi policy.
- Route chỉ chặn cross-origin bằng header `Origin` (request không có `Origin` vẫn được phép cho client không phải browser); endpoint **không có auth hay rate limit**. Trước khi bật provider (`OPENROUTER_API_KEY`), phải gate `/api/agent-chat` ở tầng deployment (WAF/proxy/edge auth) — nếu không, đây là proxy mở dùng key của chủ site.
- Env (chỉ đọc server-side trong `model/provider.ts`): `AGENT_MODEL_PROVIDER` là model id của OpenRouter (ví dụ `openai/gpt-5-mini`), `OPENROUTER_API_KEY` là key trả tiền cho model. Thiếu một trong hai (`AGENT_MODEL_PROVIDER` hoặc `OPENROUTER_API_KEY`) → `getModel()` throw `Agent model chưa được cấu hình` và route trả 503.

## Thêm một surface

1. **Primitive** trong `src/agent/primitives/<name>-control.tsx`:
   - `definePrimitive({ name, label, options, state, sync, api, slots, agent: { actions } })`.
   - `options` khai báo kind: `value: "value" | "string"`, callback: `"callback"`.
   - `api` dùng `createChange(context)` để phát thay đổi; state cuối cùng vẫn do parent giữ.
   - `createParts(primitive, { root: "div" })`, rồi export component wrapper với controlled props (`value`, `onValueChange`, …).
2. **Policy**: thêm dòng vào `RULES` trong `policy.ts` (hoặc để deny mặc định nếu nguy hiểm).
3. **Parser**: thêm lệnh vào `console-parser.ts` và mô tả trong `HELP` của `agent-console.tsx`. Nếu model cũng nên gọi được, thêm tool trong `model/tools.ts` và map trong `toConsoleCommand`.
4. **Test** trong `apps/web/tests/`:
   - primitive: `createAgent()` thật + `agent.act({ steps: [{ ref, action, args }] })`, assert `onValueChange` (nhớ `source: "agent"`).
   - policy: thêm case vào `policy.test.ts`.
   - parser: thêm case vào `console-parser.test.ts`.
   - nếu là submit/confirm: test cả hai nhánh cho phép và từ chối.
5. **Gắn vào UI**: wrap control Base UI trong primitive tại component trang, truyền `value`/`onValueChange` từ state cha.

## WebMCP

`register-webmcp.tsx` đăng ký `act/query/snapshot` với `document.modelContext` khi browser hỗ trợ, và gỡ khi unmount. `allow` của WebMCP chỉ cho bước policy `allow`; bước `confirm` bị từ chối vì WebMCP không có UI xác nhận của người dùng. Đây là API draft, không có trong DOM lib nên type được khai báo cục bộ.

## Yêu cầu môi trường

`ai@7` yêu cầu Node >= 22.

## Beta pin

`apps/web/package.json` pin đúng `@ui-sdk/core` và `@ui-sdk/react` `0.1.0-beta.25` (không `^`). Hai package phải cùng version. API beta đổi nhanh: đọc `.d.ts` trong `node_modules/@ui-sdk/*/dist` trước khi dùng option/action mới, và không nâng version ngoài task có chủ đích.
