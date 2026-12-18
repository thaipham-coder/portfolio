# Thiết kế: Áp nội dung thật lên bề mặt mẫu

Ngày: 2026-12-17 · Trạng thái: **đã triển khai** (cập nhật 2026-12-18) · Nhánh: `feat/sample-presentation`

## 1. Bối cảnh và mục tiêu

Bề mặt trình bày theo repo mẫu đã chạy được với nội dung mẫu tạm. Bước này thay nội dung mẫu bằng **nội dung thật của chủ site**, giữ bố cục mẫu, và biến nó thành **giao diện chính thức** (bỏ cờ tạm). Ngôn ngữ giao diện chuyển sang tiếng Việt, gồm cả các nhãn agent cũ ("agent" → "trợ lý", "new chat" → "cuộc trò chuyện mới", "recent" → "lịch sử trò chuyện").

Agent vẫn là của chủ site: model, tools, dữ liệu và câu trả lời về Hồng Thái không đổi.

## 2. Mục tiêu / Không phải mục tiêu

**Mục tiêu**

- Trang hiển thị nội dung thật trong bố cục mẫu: hero, experience, projects, blog, research (placeholder), education & certificates (học vấn + 16 chứng chỉ IBM), skills, contact, footer.
- Chứng chỉ thật (16 mục IBM, PDF gốc + ảnh preview) và QR Zalo được bổ sung ngày 18/12 từ file người dùng cung cấp.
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
| Mạng xã hội | X `hongthai_dev`, LinkedIn `thaipham-coder`, Facebook `dev.thaipham`; Zalo qua QR (bổ sung 18/12) |
| Kỹ năng | Tôi tự soạn theo nhóm, người dùng duyệt lại |
| Chứng chỉ | 16 chứng chỉ IBM theo thứ tự LinkedIn: tên, ngày cấp, link Coursera, PDF gốc + ảnh preview (bổ sung 18/12) |
| Research/publication | Bỏ |
| Sự kiện/hội thảo | Bỏ |
| Roles xoay vòng | Tôi tự soạn, người dùng duyệt lại |
| Period/link của dự án | Không có |
| Nhãn loại kinh nghiệm | Tôi tự chọn |
| Section rỗng | Giữ chỗ "Coming soon" |
| Blog | Giữ lại |
| Ngôn ngữ | Nhãn section tiếng Việt; "agent" → "trợ lý", "new chat" → "cuộc trò chuyện mới", "recent" → "lịch sử trò chuyện" |
| location + timezone | Giữ, hiện trong card Liên hệ |
| quote | Giữ, hiện trong card Liên hệ |
| Project.body | Giữ, mở rộng ngay trong card dự án |
| Section "Cách hoạt động" | Bỏ |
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
| `education` | Học vấn & chứng chỉ | 1 học vấn + 16 chứng chỉ IBM (timeline) |
| `skills` | Kỹ năng | nhóm kỹ năng + hover card |
| `contact` | Liên hệ | card liên hệ + Zalo QR + đặt lịch |

Section đánh số 01–07 sau hero theo đúng thứ tự trên. Chỉ còn Research giữ ô dashed "Coming soon" như mẫu.

### 5.2 Dữ liệu

- `src/data/profile.ts` **giữ nguyên** (type được agent tools đọc). Toàn bộ dữ liệu chỉ để trình bày nằm ở `src/data/site.ts` (mới):
  - `SITE`: `firstName: 'Thái'`, `avatar: '/images/avatar.png'`, `zaloQr: { src: '/images/zalo-qr.jpg', width: 840, height: 1280 }`, `roles` (4 vai trò xoay vòng), `socials` (GitHub, X, LinkedIn, Facebook).
  - `CERTIFICATIONS`: 16 chứng chỉ IBM theo thứ tự LinkedIn — `{ title, issuer: 'IBM', date: 'YYYY-MM-DD', href (Coursera), pdf, preview }`.
  - `EXPERIENCE_BADGES`: D2DHOME "Toàn thời gian", Singita "Từ xa", BFI "Toàn thời gian" (không thêm field vào `Experience`).
  - `SITE_SECTIONS`: 8 section id + nhãn tiếng Việt + icon; `SKILL_GROUPS` + `SKILL_INFO` (mô tả tiếng Việt, link chính thức) — không tách `data/skills.ts`.
- Asset thật:
  - `public/images/avatar.png` (tải từ GitHub), `public/images/logos/d2dhome.png`, `public/images/logos/beyours.png` (favicon trang chủ); Singita dùng `AvatarFallback` chữ "S".
  - `public/images/certificates/<id>.pdf` (16 PDF gốc) + `public/images/certificates/previews/<id>.jpg` (trang 1 render 800×618, JPEG quality 80, tổng ~1,05 MB).
  - `public/images/zalo-qr.jpg` (thẻ Zalo 840×1280, không chứa email/phone).
- Dự án: `Project` không có ảnh → card render fallback dot-grid + tên.

### 5.3 Bề mặt trang (Trang)

- Hero: "Chào, mình là Thái 👋", dòng roles, avatar, bio thật, CTA "Hỏi trợ lý", icon social.
- Experience: card công việc; bỏ khối Events.
- Projects: carousel như hiện tại; bỏ period/link khi rỗng.
- Blog: `SampleSection id="blog" index={3} title="Blog"` chứa `PostList` hiện có (accordion mở rộng), state cục bộ trong section.
- Research: `SampleSection id="research" index={4} title="Nghiên cứu"` + ô "Coming soon".
- Education: cột trái 1 mục học vấn; cột phải timeline 16 chứng chỉ IBM (badge chữ "IBM" trên đường kẻ dọc): tiêu đề link Coursera, dòng "IBM · <ngày>" (vd. `18 tháng 2, 2024`), icon PDF mở bản gốc, `HoverCard` hiện ảnh preview 800×618; **bỏ** reference fan (không có dữ liệu, không phải section).
- Skills: chip + hover card từ `SKILL_INFO`; không còn "Used in my projects".
- Contact: card "Muốn trò chuyện?" với socials từ `SITE.socials` (GitHub, X, LinkedIn, Facebook), nút **Zalo** mở `Dialog` chứa thẻ QR 840×1280 (`SITE.zaloQr`, `max-h-[62vh]`, tiêu đề "Liên hệ qua Zalo") và nút "Đặt lịch trò chuyện" mở `SampleBookingSheet` (`SamplePageView` nhận thêm `onOpenBooking`). Không email.
- Footer: © năm Phạm Hồng Thái + "Thích hỏi trực tiếp? Chat với trợ lý".
- `packages/ui`: nút đóng ẩn (`sr-only`) và nút Close trong `Dialog`/`Sheet` dịch thành "Đóng".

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
- Bổ sung 18/12: test chứng chỉ (16 mục, thứ tự, link Coursera, PDF, ngày tiếng Việt) và test mở/đóng dialog QR Zalo; test nút "Đóng" của `Dialog`/`Sheet`.
- Xoá test của bề mặt bị xoá ở 5.7.
- `pnpm turbo run lint typecheck test build` xanh.
- Thủ công trong browser: cả hai tab, light/dark, mobile drawer, rail, booking sheet, hover card, blog mở rộng, hover chứng chỉ, dialog Zalo.

## 7. Rủi ro

- Diff lớn (nội dung thật + dọn bề mặt) → chia milestone: nội dung thật trước, dọn dẹp sau, mỗi bước gate xanh.
- Tải asset từ GitHub/website có thể lỗi → fallback `Avatar` chữ viết tắt / dot-grid.
- Xoá nhầm component dùng chung → kiểm tra import bằng `rg` trước mỗi lần xoá, gate xanh sau từng nhóm.
- Blog cần renderer blocks hiện có → tái dùng `PostList`, không viết lại.
- Ảnh chứng chỉ/Zalo QR đến sau → đã nhận đủ 18/12 (16 PDF, 16 preview JPEG, `zalo-qr.jpg`); không còn placeholder ngoài Research.

## 8. Việc để builder tự quyết

- Câu chữ tiếng Việt cụ thể của các nhãn nhỏ, mô tả skill, roles.
- Danh sách kỹ năng chính xác và số lượng.
- Có giữ các test cũ nào còn giá trị cho bề mặt mới.

## 9. Kết quả triển khai (2026-12-18)

- Nhánh `feat/sample-presentation` (36 commit trên `main`), đầu nhánh `80f4d3f`; chưa push/merge — chờ người dùng duyệt lại lần cuối.
- Gate `pnpm turbo run lint typecheck test build`: 13/13 task xanh; web 189 test / 39 file; UI 25 test / 6 file.
- Kiểm tra browser thật (desktop 1536×730, mobile 390×844): 16 chứng chỉ hiển thị đủ, hover preview đúng ảnh, link Coursera/PDF mở tab mới, nút Zalo mở dialog QR rồi đóng được, không có email/phone.
- Asset mới trong `apps/web/public/images/`: `certificates/*.pdf` (16), `certificates/previews/*.jpg` (16, 800×618, ~1,05 MB), `zalo-qr.jpg` (840×1280).
- Còn tồn ngoài đợt này: `HANDOFF.md` vẫn mô tả bề mặt cũ; minor đã hoãn (chiều cao card carousel, icon thừa, `SOCIAL_ICONS` lặp, avatar PNG 144 KB, `src/lib/resolve-slot.ts` mồ côi, comment "Temporary shell" trong `sample/app-shell.tsx`).
