# Thiết kế: Áp nội dung thật lên bề mặt mẫu

Ngày: 2026-12-17 · Nhánh nối tiếp `feat/sample-presentation`

## 1. Bối cảnh và mục tiêu

Bề mặt trình bày theo repo mẫu đã chạy được với nội dung mẫu tạm. Bước này thay nội dung mẫu bằng **nội dung thật của chủ site**, giữ bố cục mẫu, và biến nó thành **giao diện chính thức** (bỏ cờ tạm). Ngôn ngữ giao diện chuyển sang tiếng Việt, gồm cả các nhãn agent cũ ("agent" → "trợ lý", "new chat" → "cuộc trò chuyện mới", "recent" → "lịch sử trò chuyện").

Agent vẫn là của chủ site: model, tools, dữ liệu và câu trả lời về Hồng Thái không đổi.

## 2. Mục tiêu / Không phải mục tiêu

**Mục tiêu**

- Trang hiển thị nội dung thật trong bố cục mẫu: hero, experience, projects, blog, research (placeholder), education & certificates (placeholder), skills, contact, footer.
- Toàn bộ nhãn khung và section bằng tiếng Việt.
- Blog của chủ site vẫn tồn tại dưới dạng một section.
- Xoá nội dung mẫu (`src/data/sample`, `public/sample`) và cờ `TEMPORARY_SAMPLE`.
- Bề mặt cũ không còn được dùng nữa thì xoá kèm test của nó (cuối plan).
- `pnpm turbo run lint typecheck test build` xanh.

**Không phải mục tiêu**

- Không đổi agent (model/tools/system prompt/dữ liệu).
- Không đổi deploy, credentials, DNS, route.
- Không thêm dependency.

**Anti-goals**

- Nội dung thật bị trộn lẫn với nội dung mẫu.
- Bề mặt mới mất khả năng đọc blog hay đặt lịch.
- Xoá nhầm component còn được bề mặt mới dùng.

## 3. Quyết định người dùng đã chốt (2026-12-17)

| Việc | Chốt |
|---|---|
| Ảnh đại diện | Lấy từ GitHub `thaipham-coder` |
| Logo công ty | D2DHOME từ `d2dhome.vn`, BFI từ `beyours.vn`; Singita dùng chữ viết tắt |
| Ảnh cover dự án | Không có → fallback dot-grid + tên dự án |
| Mạng xã hội | X `hongthai_dev`, LinkedIn `thaipham-coder`, Facebook `dev.thaipham`; Zalo (QR) bổ sung sau |
| Kỹ năng | Tôi tự soạn theo nhóm, người dùng duyệt lại |
| Chứng chỉ | Có trên LinkedIn, ảnh cung cấp sau → hiện placeholder |
| Research/publication | Bỏ |
| Sự kiện/hội thảo | Bỏ |
| Roles xoay vòng | Tôi tự soạn, người dùng duyệt lại |
| Period/link của dự án | Không có |
| Nhãn loại kinh nghiệm | Tôi tự chọn |
| Section rỗng | Giữ chỗ "Coming soon" |
| Blog | Giữ lại |
| Ngôn ngữ | Nhãn section tiếng Việt; "agent" → "trợ lý", "new chat" → "cuộc trò chuyện mới", "recent" → "lịch sử trò chuyện" |
| Trạng thái sau khi áp | Giao diện chính thức |

## 4. Phương án

| | Cách | Được | Mất |
|---|---|---|---|
| **A** | **Chuyển bề mặt mẫu sang đọc dữ liệu thật, xoá module nội dung mẫu, bỏ cờ, rồi dọn bề mặt cũ không còn dùng** | Một giao diện duy nhất, đúng yêu cầu "chính thức"; không dead code | Diff lớn, phải xoá test cũ |
| B | Giữ song song hai bề mặt và cờ | Dễ so sánh | Trái yêu cầu "chính thức", dead code, hai nguồn test |

Chọn **A**. Lý do B không còn phù hợp: người dùng đã chốt đây là giao diện chính thức, nên giữ bề mặt cũ chỉ thêm nợ.

## 5. Thiết kế

### 5.1 Section và thứ tự

`SECTIONS` (tiếng Việt, dùng cho sidebar + scrollspy):

| id | Nhãn | Nội dung |
|---|---|---|
| `about` | Giới thiệu | hero |
| `experience` | Kinh nghiệm | 3 công việc |
| `projects` | Dự án | 4 dự án |
| `blog` | Blog | danh sách bài viết + mở rộng |
| `research` | Nghiên cứu | "Coming soon" |
| `education` | Học vấn & chứng chỉ | 1 học vấn + placeholder chứng chỉ |
| `skills` | Kỹ năng | nhóm kỹ năng + hover card |
| `contact` | Liên hệ | card liên hệ + đặt lịch |

Section đánh số 01–07 sau hero theo đúng thứ tự trên. Research và Education giữ ô dashed "Coming soon" như mẫu.

### 5.2 Dữ liệu

- `src/data/profile.ts`: thêm `firstName: 'Thái'`, `avatar: string`, `roles: string[]` (xoay vòng), `socials: { label: string; href: string; icon: 'github' | 'x' | 'linkedin' | 'facebook' }[]`.
- Roles nháp: `['Phát triển web', 'SEO & hiệu suất', 'AI & LLM', 'Vận hành hạ tầng']`.
- `src/data/skills.ts` (mới): `SKILL_GROUPS: { group: string; skills: string[] }[]` + `SKILL_INFO: Record<string, { what: string; uses: string; href?: string; linkLabel?: string }>` (mô tả tiếng Việt). Nhóm nháp: Front-end, Nền tảng & framework, SEO & hiệu suất, Vận hành & hạ tầng, AI & nội dung, Công cụ & triển khai.
- Nhãn loại kinh nghiệm nháp: D2DHOME "Toàn thời gian", Singita "Từ xa", BFI "Toàn thời gian" (thêm field `type` vào `Experience`).
- Asset thật: `public/images/avatar.png` (tải từ GitHub), `public/images/logos/d2dhome.png`, `public/images/logos/beyours.png` (favicon trang chủ, tải khi làm; lỗi → fallback chữ viết tắt bằng `Avatar`).
- Singita: `AvatarFallback` chữ "S".
- Dự án: `Project` không có ảnh → card render fallback dot-grid + tên.

### 5.3 Bề mặt trang (Trang)

- Hero: "Chào, mình là Thái 👋", dòng roles, avatar, bio thật, CTA "Hỏi trợ lý", icon social.
- Experience: card công việc; bỏ khối Events.
- Projects: carousel như hiện tại; bỏ period/link khi rỗng.
- Blog: `SampleSection id="blog" index={3} title="Blog"` chứa `PostList` hiện có (accordion mở rộng), state cục bộ trong section.
- Research: `SampleSection id="research" index={4} title="Nghiên cứu"` + ô "Coming soon".
- Education: cột trái 1 mục học vấn; cột phải "Coming soon" (chứng chỉ); **bỏ** reference fan (không có dữ liệu, không phải section).
- Skills: chip + hover card từ `SKILL_INFO`; không còn "Used in my projects".
- Contact: card "Muốn trò chuyện?" với nút X, Facebook, GitHub, LinkedIn và nút "Đặt lịch trò chuyện" mở `SampleBookingSheet` (`SamplePageView` nhận thêm `onOpenBooking`). Không email.
- Footer: © năm Phạm Hồng Thái + "Thích hỏi trực tiếp? Chat với trợ lý".

### 5.4 Shell

- Sidebar: avatar GitHub + "Phạm Hồng Thái" + roles xoay; mode switch nhãn **Trợ lý / Trang**; danh sách 8 section; footer social (GitHub, X, LinkedIn, Facebook) + theme + credit.
- Mobile header: tương tự, mode switch Trợ lý/Trang.
- Rail: nhãn Trợ lý/Trang.
- Agent mode: "Cuộc trò chuyện mới", "Lịch sử trò chuyện", placeholder "Chưa có hội thoại."

### 5.5 Bề mặt agent

- Giữ toàn bộ hành vi; chỉ đổi chữ: "Xin chào, mình là trợ lý của Hồng Thái.", các nhãn trạng thái giữ nguyên ("Đang suy nghĩ…"…).
- Starter prompts giữ của chủ site (tiếng Việt, về Hồng Thái).
- kbd hint dịch: "Gõ / để nhập · ⌘B để mở/đóng sidebar".

### 5.6 Xoá nội dung mẫu và cờ

- Xoá `src/data/sample/**`, `public/sample/**`, `tests/sample-data.test.ts`.
- Xoá `config/temporary-sample.ts`; `AppShell` chỉ còn bề mặt mới (bỏ prop `presentation`).
- Cập nhật các test sample sang dữ liệu thật.

### 5.7 Dọn bề mặt cũ (cuối plan)

Xoá mọi file không còn được import bởi bề mặt mới, kèm test của nó; ví dụ dự kiến: `content-view.tsx`, `sidebar.tsx` (bản cũ - trừ phần bề mặt mới còn dùng), `site-header.tsx`/`site-footer.tsx` cũ, `agent-console.tsx`, `agent/chat-view.tsx`, `agent/agent-welcome.tsx`, `agent/prompt-input.tsx`, `mode-switch.tsx` cũ (chuyển `ShellMode` sang file mới), `projects-section.tsx` cũ, `presentational/*` không còn dùng, cùng các test tương ứng (`app-shell`, `content-view`, `pages`, `how-it-works`, `sidebar-rail`, `site-footer`, `mode-switch`, `projects-section`, `agent-welcome`, `agent-prompt-input`, `agent-console`, `agent-chat-width`, `agent-deferred-ui`, `agent-status-row`, `agent-scroll-to-bottom`, …).

Quy tắc: chỉ xoá khi `rg` không còn chỗ nào import (kể cả test); giữ mọi thứ bề mặt mới còn dùng (`BookingSection`, `PostList`, agent parts/provider/tools, `ThemeSwitch`, `ThemeToggle`, …). Danh sách cuối cùng chốt ở thời điểm thực hiện.

Tên thư mục `components/sample/**` giữ nguyên trong đợt này để diff gọn; đổi tên (ví dụ `components/site/**`) là việc riêng nếu người dùng muốn.

## 6. Test và kiểm chứng

- Test mới/cập nhật: hero dùng nội dung thật; 8 section render; blog hiện post thật; skills hover card dùng `SKILL_INFO`; contact không có `mailto:`; chuyển Trợ lý ↔ Trang; không còn import từ `data/sample`.
- Xoá test của bề mặt bị xoá ở 5.7.
- `pnpm turbo run lint typecheck test build` xanh.
- Thủ công trong browser: cả hai tab, light/dark, mobile drawer, rail, booking sheet, hover card, blog mở rộng.

## 7. Rủi ro

- Diff lớn (nội dung thật + dọn bề mặt) → chia milestone: nội dung thật trước, dọn dẹp sau, mỗi bước gate xanh.
- Tải asset từ GitHub/website có thể lỗi → fallback `Avatar` chữ viết tắt / dot-grid.
- Xoá nhầm component dùng chung → kiểm tra import bằng `rg` trước mỗi lần xoá, gate xanh sau từng nhóm.
- Blog cần renderer blocks hiện có → tái dùng `PostList`, không viết lại.
- Ảnh chứng chỉ/Zalo QR đến sau → placeholder/slot sẵn sàng.

## 8. Việc để builder tự quyết

- Câu chữ tiếng Việt cụ thể của các nhãn nhỏ, mô tả skill, roles.
- Danh sách kỹ năng chính xác và số lượng.
- Có giữ các test cũ nào còn giá trị cho bề mặt mới.
