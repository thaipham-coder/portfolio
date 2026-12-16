# Agent chat cleanup — design

> Ngày: 2026-12-16. Spec cho đợt sửa agent chat trong `apps/web`, xây trên **Vercel AI SDK v7** (`streamText` server, `useChat` client, tool parts, `addToolOutput`, `toolApproval`).

## 1. Intent và why

Người dùng thử agent bằng ngôn ngữ tự nhiên thấy 4 khó chịu:

1. Agent lặp thao tác vô ích (`query` gọi 3 lần trả `[]`, `snapshot` đi sau mỗi tool call).
2. Chat bị đổ dữ liệu kỹ thuật thô (`book { "ok": true, "steps": [...] }`) và suy nghĩ tiếng Anh của model.
3. Có lúc báo lỗi rồi tự làm lại.
4. Agent được phép chuyển trang / điều hướng — không mong muốn.

Log dev server xác nhận một nguyên nhân cụ thể cho (3): `AI_MissingToolResultsError` — model gửi nhiều tool call trong một lượt, client chỉ trả kết quả một phần, rồi auto-send gửi request mới với tool call "treo". Đây là lỗi harness, không phải model.

Mục tiêu: agent chat tập trả lời và thao tác có kiểm soát, không tự điều hướng, không làm người dùng đọc dữ liệu nội bộ.

## 2. Goals / non-goals / anti-goals

**Goals**
- Gỡ hoàn toàn khả năng agent chuyển section, mở chi tiết, mở link ngoài, và tự đổi chế độ xem Trang/Agent.
- Giữ `theme` là thao tác điều khiển trang duy nhất (nền móng cho ý tưởng sau), `filter` để tìm câu trả lời, và booking theo luồng hai pha có người dùng chốt.
- Mọi tool call có đúng một kết quả trước khi gửi lượt tiếp theo; không còn `AI_MissingToolResultsError`.
- Giới hạn auto follow-up để hết lặp vô ích.
- Chỉ hiện tóm tắt dễ đọc; JSON và reasoning nằm sau cái bấm mở, không tự mở.
- Lỗi provider (429/hết hạn ngạch) hiện bằng tiếng Việt, thân thiện.

**Non-goals**
- Không đổi provider (vẫn Sandbase OpenAI-compatible), không đổi model, không đổi kiến trúc thin-server/smart-client.
- Không xóa chế độ Trang/Agent do **người dùng** tự bấm — chỉ xóa việc **agent** tự đổi nó.
- Không sửa lỗi `Công cụ không hợp lệ` gốc vì chưa tái hiện được; chỉ đảm bảo mapping tool name nhất quán.

**Anti-goals (sẽ coi là thất bại)**
- Agent vẫn gọi `/go`, `/open`, `navigate_section`, hay tự chuyển view.
- Chat vẫn in chuỗi JSON của tool output ngay khi vừa chạy xong.
- Vẫn có tool call không có output trong history gửi lên server.

## 3. Constraints

- AI SDK v7: `streamText({ tools, system, toolApproval, onError })`, `useChat({ onToolCall, sendAutomaticallyWhen, addToolOutput, addToolApprovalResponse })`.
- Next.js 16.5.1; route `/api/agent-chat` giữ `maxDuration = 60` và same-origin guard.
- Giữ hai lớp xác nhận khi **gửi** booking: native `toolApproval` + policy `confirm` (AlertDialog). Không bypass.
- TDD: mọi thay đổi hành vi có test đỏ trước khi sửa code.
- Không log hoặc commit key (`SANDBASE_API_KEY`).

## 4. Approaches đã cân nhắc

| | Giữ lại gì | Đánh đổi |
|---|---|---|
| **(1) Chọn** | `snapshot`, `query`, `theme`, `filter`, `book`, `book_submit`; bỏ `go`/`open`; filter là công cụ tìm câu trả lời; booking hai pha | Ít phá nhất, vẫn dùng bridge UI SDK; lặp tool xử lý bằng cap + settle đầy đủ |
| (2) | Chỉ giữ booking, bỏ `snapshot`/`query`/`theme`/`filter` | Hết hẳn "kiểm tra trang", nhưng mất gần hết thao tác và mất nền móng cho ý tưởng sau |
| (3) | Chat thuần, không tool điều khiển | Đơn giản nhất nhưng mất đặt lịch |

Chọn (1): khớp ý người dùng — giữ theme/filter/booking, bỏ điều hướng, chỉ theme là điều khiển trang.

## 5. Quyết định thiết kế

### 5.1 Bỏ điều hướng
- `model/tools.ts`: xóa `go`, `open` khỏi `agentTools` và `toConsoleCommand`. Các tên còn lại là nguồn duy nhất cho schema, prompt và mapping.
- `console-parser.ts`: xóa `/go`, `/open`, `parseGo`, `parseOpen` và import `SITE_NAV_REF`; cập nhật `HELP`.
- `system-prompt.ts`: bỏ danh sách section (`SECTIONS`); tool list vẫn lấy từ `Object.keys(agentTools)`.
- `register-webmcp.tsx`: bỏ tool `navigate_section` và import `SECTIONS`.
- `policy.ts`: bỏ 2 rule `site-nav`; `webmcpAllow` vì thế từ chối mọi bước điều hướng từ browser agent.
- `site-nav-bridge.tsx`: `onNavigate` thành no-op; không còn mount bridge điều hướng. Nút chuyển chế độ Trang/Agent của **người dùng** giữ nguyên, nhưng không bên nào trong agent được gọi để đổi nó.
- `tool-card.tsx` và `follow-ups.ts`: bỏ entry `go`/`open`.

### 5.2 `filter` là công cụ tìm câu trả lời
- `filter` vẫn map tới `/act filter <tag>` (cập nhật control), nhưng output trả về là **danh sách dự án khớp** dạng text ngắn (title, tags, slug) để model trả lời; không phải JSON thô. Danh sách được tính ở client từ `profile.projects` đúng lúc tool chạy.
- **Quyết định (của mình):** `addToolOutput` nhận một object có chữ `summary: string` + payload tuỳ tool. `summary` là câu tiếng Việt ngắn dùng để hiển thị; phần còn lại là dữ liệu model đọc ở lượt sau. Mọi tool đều dùng chung shape này — không có kênh riêng cho trace. `tool-line.tsx` luôn render `summary`, còn `JSON.stringify(output)` (bỏ `summary`) nằm sau toggle "Chi tiết kỹ thuật", mặc định đóng kể cả khi streaming. Nhờ vậy model vẫn có dữ liệu mà chat không bị đổ JSON.
- `buildSystemPrompt()` bổ sung một khối dữ liệu nội dung dựng từ source of truth (project catalog + vài bài blog mới nhất từ `packages/blog`), để model trả lời câu hỏi nội dung ngay cả khi không gọi tool. Không hardcode.

### 5.3 Booking hai pha, có khách chốt
- Thêm tool `book_review` (không `execute`): model gọi sau khi đã hỏi đủ ngày/giờ/tên/email/ghi chú, với input là các field đó.
- Client render một thẻ xem lại với 2 nút: **Đồng ý** / **Chỉnh sửa**.
  - "Đồng ý" → `addToolOutput` với `{ confirmed: true, ... }`, đặt cờ `bookingConfirmed` của thread, rồi để auto-send hỏi model tiếp.
  - "Chỉnh sửa" → output `{ confirmed: false }`, model hỏi lại thông tin.
- Guard client: tool call `book` / `book_submit` khi `bookingConfirmed === false` bị drop với output thân thiện "Mình chưa bắt đầu đặt lịch vì bạn chưa xác nhận thông tin." Không chạy primitive.
- Khi đã confirmed, `book` fill form như cũ; `book_submit` vẫn đi qua 2 lớp xác nhận hiện có.
- **Quyết định (của mình):** cờ là field trên mỗi `AgentSession`, không phải global. `ensureSession` khởi tạo `false`, `selectChat` khôi phục theo session, `newChat` và `/clear` reset. Tránh trường hợp mở lại session cũ thì booking được phép (hoặc bị chặn) sai.
- System prompt ghi rõ: không gọi `book`/`book_submit` trước khi `book_review` được khách đồng ý.

### 5.4 Sửa vòng lặp và tool result bị treo
- `use-agent-console.tsx`: mọi tool call trong message hiện tại phải được settle đúng một lần (`run` / `drop` / denied) và `addToolOutput` cho **tất cả** trước khi auto-send. `sendAutomaticallyWhen` chỉ trả `true` khi `pendingToolCalls` rỗng.
- Cap số lượt tự gửi liên tiếp cho mỗi user message (số cụ thể để builder chọn); **quyết định (của mình):** lượt auto-send sinh ra từ nút "Đồng ý" của `book_review` không tính vào cap, vì đó là phản hồi trực tiếp của người dùng, không phải vòng lặp tool.
- **Quyết định (của mình):** khi chạm cap mà lượt cuối chỉ có tool call, client thêm một câu assistant ngắn "Mình dừng ở đây để tránh lặp thao tác. Bạn muốn tiếp tục không?" vào thread, để người dùng luôn thấy một câu chốt.
- Khi `stop()` / abort: settle các call còn treo thành output dropped để history không lệch.
- **Quyết định (của mình):** sanitizer ở `route.ts` **bỏ cặp tool call/result bị treo** thay vì chèn result giả — result giả có thể kích hoạt đúng vòng retry ta đang dập. Nếu sau khi bỏ, assistant message còn lại không có part nào, chèn một part text ngắn "Đã bỏ qua thao tác không có kết quả." để `convertToModelMessages` vẫn có nội dung. Chặn `AI_MissingToolResultsError` ở lớp cuối.
- Dùng `streamText({ onError })` để map 429 → "Đã hết lượt gọi miễn phí, thử lại sau." và lỗi khác → thông báo tiếng Việt chung; không đổ stack.

### 5.5 Hiển thị sạch
- `handleToolCall` trả output theo shape thống nhất ở §5.2: `{ summary: string, ...payload }`, `summary` là câu tiếng Việt ngắn.
- `tool-line.tsx`: mặc định chỉ hiện `summary`; phần payload nằm sau toggle "Chi tiết kỹ thuật", `defaultOpen={false}` **kể cả đang streaming**. Gộp luôn nội dung của `ToolCard` vào đây rồi xóa `ToolCard` để mỗi tool chỉ có một dòng.
- Tool-driven call không tạo `CommandTurn` trong thread (chỉ lệnh gõ tay mới tạo); bỏ luồng đổ `command`/`result` raw lên chat.
- `reasoning-line.tsx`: `defaultOpen={false}` luôn; khi streaming chỉ hiện nhãn "Đang suy nghĩ…", không hiện text reasoning. Thêm rule "suy nghĩ bằng tiếng Việt" vào system prompt (biện pháp mềm).
- `tool-parts.ts`: giữ mapping trạng thái, bổ sung nhãn cho trạng thái dropped/confirmed nếu cần.

## 6. Test plan (tóm tắt để plan chi tiết hóa)

- Unit: `model-tools`, `console-parser`, `system-prompt`, `policy`, `tool-parts`, `tool-line/reasoning-line`, `follow-ups`, `webmcp`, `agent-console` (settle mọi call, cap auto-send, guard booking), `agent-chat-route` (sanitize history, onError 429).
- E2E mock: bỏ scenario điều hướng; thêm scenario (a) tool call nhóm 3 → đủ 3 output trước follow-up, (b) chưa confirm thì booking không chạy, (c) confirm rồi booking chạy đúng 2 dialog, (d) reasoning/JSON không tự mở.
- E2E live: cập nhật guard provider hiện tại, chạy tay local.
- Verification: `pnpm --filter web test`, `typecheck`, `lint`, `test:e2e`, build.

## 7. Phần để lại cho builder

Chi tiết từng task, file cụ thể, lệnh kiểm chứng và thứ tự commit nằm trong plan (bước tiếp theo sau khi design được duyệt). Mọi lựa chọn nhỏ không nêu ở trên (tên nhãn, màu dot, số lượt cap chính xác) là quyết định của builder, miễn không đổi hành vi đã mô tả.
