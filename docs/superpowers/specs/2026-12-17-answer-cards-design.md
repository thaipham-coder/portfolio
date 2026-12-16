# Thiết kế: Agent trả lời bằng thẻ nội dung, bỏ quyền điều khiển UI

Ngày: 2026-12-17. Trạng thái: **chờ phê duyệt**. Phạm vi: `main` only.

Spec này thay thế cách agent vận hành ở main (điều khiển UI qua `@ui-sdk` primitive + WebMCP) bằng cách trả lời từ dữ liệu portfolio, thẻ UI nằm ngay trong câu trả lời và kèm câu gợi ý hỏi tiếp. Không đụng phần còn lại của main. Các spec/plan cũ và ghi chú ngoài `main` không được dùng làm nguồn chân lý cho đợt này.

## 1. Ý định và lý do

Agent hiện có 8 tool (`snapshot|query|go|open|theme|filter|book|book_submit`) + WebMCP `navigate_section`, đi qua `policy` rồi gọi `@ui-sdk` act để đổi theme, lọc dự án, điền/gửi form đặt lịch và cuộn trang. Người dùng thấy việc agent điều khiển giao diện là không cần thiết, muốn chuyển sang kiểu repo mẫu `www.aayanmishra.com`: hỏi về dự án/kinh nghiệm/blog thì câu trả lời có thẻ dữ liệu ngay trong tin nhắn, kèm vài câu hỏi gợi ý có ý định liên quan.

## 2. Mục tiêu

- Agent chỉ **đọc dữ liệu** và trả lời; không thao tác lên trang (theme, filter, booking, navigate, open external).
- Câu trả lời: 1–2 câu tiếng Việt ngắn + thẻ render từ component presentational hiện có, đặt **sau** phần text; follow-up chip lấy theo tool vừa chạy.
- Dùng lại component presentational đã có trên trang (tách phần markup khỏi state) thay vì thiết kế thẻ mới.
- Giữ nguyên mọi thứ khác của `main`.

## 3. Không mục tiêu

- Không đổi shell 2 chế độ (Agent/Trang), sidebar, session, palette/token, route, CI/CD, credentials, DNS.
- Không đổi `/api/availability`, `/api/book`, `/llms.txt` (chỉ bỏ đoạn nhắc `navigate_section`).
- Không thêm auth/rate-limit vào code app (rủi ro `/api/agent-chat` đã có từ trước, gate ở tầng deploy).
- Không thêm saved-answers, safety policy hay BM25 blog search; không viết lại HANDOFF/spec/plan cũ.
- Không hiển thị email/phone.

## 4. Anti-goal

- Agent tự đặt lịch, tự đổi theme/filter, tự cuộn trang.
- Hai bề mặt xác nhận; nhắc đến "thẻ" trong câu text; nhân đôi component presentational.

## 5. Ràng buộc

- pnpm monorepo, Next 16.5.1 / React 19.3.1, `ai@7.1.5` (Node >= 22). Kiểm chứng: `pnpm turbo run lint typecheck test build` từ `portfolio/`.
- Dữ liệu có sẵn: `apps/web/src/data/profile.ts` (`experiences`, `projects`), `apps/web/src/lib/posts.ts` (`Post`), slots từ `/api/availability`.
- `app/page.tsx` đã truyền `profile`, `posts` xuống `AppShell` — dùng lại, không fetch lại.

## 6. Phương án đã cân nhắc

| | Cách | Đổi lại | Chọn |
|---|---|---|---|
| A | Giữ shell/session/form, chỉ thay bộ tool + render thẻ | Ít xáo trộn, đúng main | **Có** |
| B | Gộp chat-first như repo mẫu, xóa `ModeSwitch`/session/sidebar | Sát template nhưng đụng nhiều main | Không |
| C | Giữ tool điều khiển, thêm thẻ | Không bỏ được quyền điều khiển | Không |

## 7. Thiết kế chi tiết

### 7.1 Tool đọc dữ liệu

`apps/web/src/agent/model/tools.ts`: thay 8 tool bằng `get_profile`, `get_experience`, `get_projects(slugs?)`, `search_blog(query)`, `get_availability(date)`. Vẫn khai báo không `execute` (server chuyển tool call về client). `handleToolCall` (`components/agent/use-agent-console.tsx:168`) bỏ path `toConsoleCommand` → `runCommand` → `agent.act`, trả object có cấu trúc thẳng qua `addToolOutput({ tool, toolCallId, output })`. Xóa `toolApproval` của `book_submit` trong `app/api/agent-chat/route.ts`; giữ `maxDuration = 60` (không đụng).

**Call của mình — contract output → thẻ:** tool output mang **toàn bộ object đã chọn** để vừa làm sự thật cho model ở lượt sau, vừa làm props cho thẻ; widget render từ `part.output`, không cần luồn `profile`/`posts` vào `ChatView`. Cụ thể: `get_profile` → text (không có thẻ); `get_experience` → `{ experiences, education }`; `get_projects(slugs?)` → `{ items: Project[] }` lọc theo slug (không slug = tất cả); `search_blog(query)` → `{ items: Post[] }` khớp substring trên title/excerpt/tags; `get_availability(date)` → `{ date, slots, timezone }`. Component presentational nhận đúng các object đó làm props. Ngoại lệ: chỉ luồn một callback `onOpenBooking` từ `AppShell` xuống `ToolWidget` cho nút "Mở form đặt lịch" (do người dùng bấm).

### 7.2 Thẻ trong câu trả lời

Tách phần presentational (nhận props, không fetch/effect/bridge) từ phần stateful:

| Nguồn trên main | Component mới | Phần giữ lại |
|---|---|---|
| `content-view.tsx:85–122` (experience + education) | `ExperienceList` | `id="experience"`, `SectionHeading`, scrollspy |
| `blog-section.tsx:26` | `PostList({ posts, expandedKey?, onExpand? })` | `id="blog"`, heading, `openKey` |
| `projects-section.tsx:13` | `ProjectCards({ projects, expandedSlug?, onExpand? })` | `id="projects"`, `openKey`, filter UI |
| `booking-form.tsx:171–200` + `:147–169` | `BookingSummary({ value, slots, ... })` | fetch slots, draft, submit, `formKey`, meetingUrl |

Đặt ở `apps/web/src/components/presentational/` (không đẩy vào `packages/ui`). `components/agent/tool-widget.tsx` (thay `tool-card.tsx`) ánh xạ tên tool → component và nhận props từ `part.output` theo contract ở §7.1 (không luồn dữ liệu). Trong `chat-view.tsx`, gom widget từ các tool part và render **sau** vòng `map` parts (trước follow-up), giữ `<ToolLine>` làm nhật ký tool — không render trong loop tool part (nếu không thẻ sẽ đứng trước text).

**Call của mình — ngày tháng:** `date` là tham số **bắt buộc** của `get_availability` theo đúng validate của `GET /api/availability`; `buildSystemPrompt()` chèn ngày hôm nay (`new Date().toISOString().slice(0, 10)`) để model có giá trị hợp lệ. `handleToolCall` fetch `/api/availability?date=...` mỗi lần tool chạy, lỗi trả `{ date, slots: [], error: 'Không tải được khung giờ trống. Vui lòng thử lại.' }` (đúng chuỗi hiện có ở `booking-section.tsx:90`). Thẻ hiển thị chính `date` do tool trả. Không cache, không fallback mầm ngày ở client.

Thẻ đặt lịch là read-only: `get_availability` trả slot, `BookingSummary` hiện giờ trống + nút "Mở form đặt lịch" gọi `navigate('book')` do **người dùng bấm** (callback `onOpenBooking` luồn từ `AppShell`). Không gửi lịch từ chat.

### 7.3 Follow-up, prompt, lời mở đầu

`components/agent/follow-ups.ts`: map theo tên tool đọc, chọn tool cuối chạy, tối đa 3 câu tiếng Việt; giữ cách chip chỉ hiện ở assistant message cuối (`chat-view.tsx:86`). `buildSystemPrompt()` (`agent/model/system-prompt.ts:27`) viết lại: agent trả lời về Thái từ tool, gọi tool trước khi nói fact, 1–2 câu, in đậm tên riêng, không heading/list/emoji, **không nhắc thẻ**, thiếu dữ liệu thì nói không biết. `agent-welcome.tsx:44–45` bỏ cụm "điều hướng trang"; `HELP` (`use-agent-console.tsx:119–135`) chỉ còn `/help`, `/clear`. `starter-prompts.ts` giữ nguyên.

**Call của mình — yêu cầu điều khiển UI:** khi được yêu cầu đổi theme, lọc dự án, cuộn/mở trang, mở link hay đặt lịch, agent trả lời ngắn gọn rằng mình chỉ trả lời về nội dung portfolio và người dùng tự thao tác với điều khiển có sẵn trên trang; không gọi tool điều khiển, không hứa "đã làm". Follow-up không gợi ý các tác vụ điều khiển đó. Prompt có 1 test cho nhánh này.

### 7.4 Gỡ bỏ

Xóa: `agent/primitives/*` (5 file), `agent/policy.ts`, `agent/confirm.tsx`, `agent/highlight.ts`, `agent/register-webmcp.tsx`, `components/site-nav-bridge.tsx`, `components/theme-bridge.tsx`, `components/agent/tool-card.tsx`. Bỏ wrapper primitive trong `projects-section.tsx`, `booking-section.tsx`; bỏ `ConfirmProvider` khỏi `app/layout.tsx:37`; bỏ block `[data-agent-active]` trong `app/globals.css:13`; gỡ `@ui-sdk/core`/`@ui-sdk/react` khỏi `package.json` + lockfile. `console-parser.ts` thu còn `/help`, `/clear`.

### 7.5 Test

Viết lại/xóa các test gắn tool điều khiển: `console-parser`, `policy`, `model-tools`, `webmcp`, `theme-control`, `theme-bridge`, `project-filter-control`, `site-nav-control`, `site-nav-bridge`, `booking-control`, `booking-submit`, `confirm`, `highlight`, `tool-card`, `agent-approval`, `agent-tool-call-order`, `model-constraints`, `agent-chat-route`, `agent-trace`, `follow-ups`, `system-prompt`, `agent-welcome`, `agent-console-state/sessions`, `app-shell` (case `/go` tại dòng 150), `pages` (assert dòng 74), `booking-form` (dòng 158/195), `agent-prompt-input`. E2E `agent-chat.mock.spec.ts` / `agent-chat.live.spec.ts` đổi thành câu hỏi nội dung. Thêm test cho map tool → widget, follow-up theo tool cuối, và component presentational vẫn render đúng trên Trang.

## 8. Để lại cho builder

Tên file component cụ thể, chia nhỏ test thế nào, giữ hay bỏ animation của thẻ, chi tiết CSS. Không cần hỏi lại người dùng cho các mục này.
