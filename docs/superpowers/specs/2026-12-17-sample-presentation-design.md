# Thiết kế: Trình bày giống repo mẫu, dựng trên khung shadcn

Ngày: 2026-12-17 · Nhánh: `feat/sample-presentation`

## 1. Bối cảnh và mục tiêu

Website phamhongthai.cv (monorepo `portfolio`, app `portfolio/apps/web`) có shell hai chế độ **Agent** / **Trang**. Người dùng muốn thấy đúng cách trình bày của repo mẫu `C:\Users\admin\www.aayanmishra.com` (Next.js + Tailwind thuần, **không dùng shadcn**) áp lên website của mình:

- Cả **khung ngoài** (sidebar, header mobile, hiệu ứng chuyển chế độ) lẫn **ruột hai tab**.
- Mọi khối UI dựng bằng component shadcn trong `packages/ui` của dự án, không bê `components/ui/*` tự viết của mẫu.
- Nội dung hiển thị **tạm thời lấy 100% từ repo mẫu**; nội dung thật vẫn nằm trong repo nhưng không render.
- **Agent vẫn là của người dùng**: model, tools, dữ liệu và câu trả lời về Hồng Thái giữ nguyên; chỉ khoác giao diện mẫu.

Đây là thay đổi **tạm thời để đánh giá cách trình bày**, nên phải bật/tắt được bằng một công tắc duy nhất.

## 2. Mục tiêu / Không phải mục tiêu

**Mục tiêu**

- Shell trình bày theo mẫu nhưng vẫn là `Sidebar` của shadcn (inset, collapse về rail, drawer mobile).
- Tab Trang: đúng bố cục classic view của mẫu — hero, section đánh số 01–06, card, carousel dự án, references, contact, footer.
- Tab Agent: đúng bố cục chat của mẫu — empty state căn giữa, thread `max-w-2xl`, composer dính đáy, follow-up pill.
- Nội dung trang lấy từ module dữ liệu mẫu tạm; asset copy vào `public/sample/`.
- Một cờ `TEMPORARY_SAMPLE`; tắt cờ là trở lại nguyên trạng giao diện hôm nay.
- Giữ xanh `pnpm turbo run lint typecheck test build`.

**Không phải mục tiêu**

- Không đổi model, tools, system prompt hay dữ liệu của agent.
- Không port chat store, photo input, project modal, playground, blog, trang legal, Supabase của mẫu.
- Không xoá vĩnh viễn nội dung/component hiện có.
- Không đổi route, deploy, credentials, DNS.

**Anti-goals** (thất bại dù chạy được)

- Tắt cờ mà không trả lại được giao diện cũ.
- Copy logic mẫu làm vỡ hành vi agent hiện tại.
- Đặt hai bên cạnh nhau vẫn thấy khác rõ về bố cục.

## 3. Ràng buộc và quyết định đã chốt

- **shadcn/ui là nền** cho mọi khối UI; không bê primitive tự viết của mẫu.
- `motion` vẫn là công cụ cho hiệu ứng (đã là dependency của `apps/web`).
- Nhãn hai chế độ giữ **"Agent" / "Trang"** (quyết định cũ trong `HANDOFF.md`), không đổi thành Bloom/Regular.
- **Không hiển thị email/phone** (quyết định cũ). Nội dung mẫu có email → lược bỏ, thay bằng link X/GitHub. Đây là điểm cố ý lệch khỏi "100% nội dung".
- Agent của người dùng vẫn là agent duy nhất: provider Sandbase, tools đọc profile/posts thật, prompt tiếng Việt.
- Nội dung thật (`apps/web/src/data/profile.ts`, `content/blog`, `packages/blog`…) **không sửa**.
- Các thay đổi docs chưa commit trên `main` không bị đụng tới.

## 4. Phương án

| | Cách | Được | Mất |
|---|---|---|---|
| A | Reskin tại chỗ các component hiện có | Ít file mới | Đụng bề mặt đang có test, khó trả lại nguyên trạng |
| **B** | **Bề mặt song song + công tắc tạm** | **Cô lập, tắt cờ là trả lại; giữ agent hiện tại** | **Trùng lặp code trong lúc tạm thời** |
| C | Port nguyên repo mẫu rồi thay dần primitive shadcn | Ra hình giống nhanh nhất | Kéo theo chat store, photo input, modal, playground của mẫu; đụng agent; không thật sự "khuôn khổ shadcn" |

**Chọn B** vì mục tiêu là "tạm thời" + khả năng trả lại, và không được đụng agent.

## 5. Kiến trúc

### 5.1 Công tắc và cấu trúc file

- `apps/web/src/config/temporary-sample.ts`:
  `export const TEMPORARY_SAMPLE = true;`
- `AppShell` nhận prop tuỳ chọn `presentation?: 'sample' | 'default'`, mặc định theo cờ. Test cũ render `presentation="default"` để kiểm tra nguyên trạng; test mới render `"sample"`.
- File mới:

```
apps/web/src/config/temporary-sample.ts
apps/web/src/data/sample/portfolio.ts      # nội dung mẫu đã adapt type
apps/web/src/data/sample/sections.ts        # 7 section của mẫu
apps/web/src/components/sample/
  sidebar.tsx                              # bề mặt sidebar kiểu mẫu (trong SidebarRoot của shadcn)
  mode-switch.tsx                          # pill Agent/Trang với icon như mẫu
  page-view.tsx                            # khung cuộn + progress bar + scrollspy + footer mẫu
  page/hero.tsx
  page/section.tsx                         # header section đánh số + đường kẻ động
  page/experience.tsx                      # work + events
  page/projects.tsx                        # carousel card dự án
  page/research.tsx
  page/education.tsx                       # education/certificates + references fan
  page/skills.tsx
  page/contact.tsx
  agent/console.tsx                        # bề mặt agent kiểu mẫu, dùng useAgentConsole
  agent/welcome.tsx
  agent/composer.tsx
apps/web/public/sample/images/…             # asset copy từ repo mẫu
```

- Không sửa component cũ, trừ ba điểm nối: `app-shell.tsx` (nhánh theo `presentation`), `site-header.tsx` (nhánh hiển thị), và test `app-shell` cũ (truyền `presentation="default"`).

### 5.2 Nội dung mẫu

- `data/sample/portfolio.ts` copy từ `lib/portfolio.ts` của mẫu: `profile` (name, firstName, agent, handle, roles, role, avatar, bio, links), `experience`, `events`, `projects`, `publications`, `education`, `certificatePreviews`, `referenceCards`, `educationGroups`, `skills`. Type adapt theo convention của app.
- `data/sample/sections.ts`: 7 section `about | experience | projects | research | education | skills | contact` kèm icon lucide.
- Asset cần cho bố cục được copy sang `public/sample/images/…` và path trong data đổi theo: avatar, logo công ty, ảnh 8 dự án, ảnh chứng chỉ, reference card mờ. **Không** copy blog images, videos, PDF.
- Bio của mẫu có markup `[[id|label]]` (term linking): chỉ render phần `label` thành chữ có gạch chân mảnh, **không** port glossary/popover.

### 5.3 Shell và sidebar

Sample mode vẫn nằm trong `SidebarProvider`; `SampleSidebar` tự bọc `SidebarRoot variant="inset" collapsible="icon"` (shadcn), nội dung:

- **Header**: `Avatar` ảnh mẫu + tên + dòng vai trò xoay vòng (component motion nhỏ) + `Button` ghost thu gọn.
- **ModeSwitch**: `ToggleGroup` với pill `layoutId` như hiện tại, thêm icon `Mark`/`LayoutGrid`, nhãn **Agent / Trang**.
- **Content**:
  - Agent mode → danh sách session giữ nguyên logic hiện có (`New chat`, `Recent`, item active, nút xoá).
  - Trang mode → danh sách 7 section của mẫu (`SidebarGroup` + `SidebarMenu`, pill active), bấm là cuộn tới section.
- **Footer**: socials thật của mẫu (GitHub, X, LinkedIn, Hugging Face — **không email**), `ThemeSwitch`, dòng credit nhỏ hiện có.
- **Rail** (thu gọn): mở rộng, hai nút chế độ (icon), New chat khi ở Agent, `ThemeToggle`, `Avatar`.
- **Mobile**: `Sidebar` tự dựng sheet như hiện tại; nội dung panel dùng lại bề mặt trên.
- **Header mobile**: `SidebarTrigger`, avatar mẫu + firstName, `ThemeToggle`, `ModeSwitch`.

### 5.4 Tab Trang

`SamplePageView` tự quản vùng cuộn (khi cờ bật, `SidebarInset` bỏ `overflow-y-auto` để bề mặt mẫu cuộn như mẫu):

- Progress bar đầu trang (`useScroll` + `useSpring` + motion, giống mẫu).
- Cột `mx-auto max-w-3xl px-5 sm:px-8`.
- Scrollspy `IntersectionObserver` báo `activeSection` cho sidebar.
- **Hero**: `TextReveal` "Hi, I'm Aayan 👋", dòng vai trò, avatar phải, bio, `Button` "Ask Bloom" (icon Mark) + icon social.
- **Section**: số mono, tiêu đề, đường kẻ động; nội dung `BlurFade` in-view.
- **Experience & events**: card công việc (logo, `Badge` type, period, role, summary), card event (icon Award, `Badge`, ngày/địa điểm, summary).
- **Projects**: carousel 2 card (1 trên mobile), tự chạy 3.5s, dừng khi hover/focus/ngoài màn hình/tab ẩn/reduced motion, nút prev/next, chấm tiến trình; card = ảnh 16/9, tên, period, summary 3 dòng, `Badge` tags, link dự án, nút "Ask Bloom".
- **Research**: danh sách card với `Badge` status, tiêu đề, summary, icon mở.
- **Education & certificates**: 2 cột; cột certificates là timeline có logo chấm; chỗ trống hiện ô dashed "Coming soon"; hover ảnh chứng chỉ dùng `Tooltip` chứa ảnh; dưới là fan 3 reference card mờ (card giữa lớn hơn, hơi xoay).
- **Skills**: nhóm + `Badge` outline cho từng skill.
- **Contact**: `Card` lớn có dot-grid, tiêu đề, mô tả, nút mạng xã hội (X/GitHub/LinkedIn/Hugging Face — không email).
- **Footer mẫu**: © năm + nút "Prefer to just ask? Chat with Bloom" → chuyển sang Agent. Khi ở sample mode, `SiteFooter` cũ không render (footer nằm trong page view).
- **CTA chuyển chế độ** (quyết định của người dùng, 2026-12-17): giữ nhãn như mẫu; bấm **chỉ chuyển sang tab Agent**, không tự gửi câu hỏi và **không focus ô nhập** — người dùng tự bấm vào ô khi cần nhắn. Áp cho mọi CTA của bề mặt mẫu (hero, card dự án, footer).

### 5.5 Tab Agent

`SampleAgentConsole` dùng chung `useAgentConsole` (không state riêng):

- **Empty state**: dot-grid, `Avatar` ảnh mẫu + badge `Mark`, heading `TextReveal` (giữ lời chào tiếng Việt hiện tại), phụ đề, `SampleComposer`, lưới starter prompt hiện tại, dòng kbd hint.
- **Thread**: `MessageScroller` shadcn, cột `max-w-2xl gap-8`; user message là `Bubble` bo 20/br-md; assistant có cột `Mark` avatar trạng thái, các part hiện có (`ReasoningLine`, `Markdown`, `ToolLine`, `ToolWidget`), dòng activity, actions row (Copy + thumbs chỉ đổi trạng thái cục bộ như mẫu) và follow-up pill (`Button` outline rounded-full + icon `CornerDownRight`).
- **Composer**: `InputGroup` shadcn style `rounded-[22px] border bg-surface shadow`; placeholder xoay vòng (danh sách tiếng Việt của người dùng); nút tròn gửi/dừng (`InputGroupButton` rounded-full size-8, icon `ArrowUp`/`Square`).
- Giữ dòng trạng thái ("Đang suy nghĩ…" + Mark), nhịp thinking và follow-ups của người dùng.
- **Nút "Mở form đặt lịch"** trong widget booking (call của tôi): mở `Sheet` shadcn chứa `BookingSection` thay vì điều hướng tới `#book` — trang mẫu không có section `book`. Agent giữ nguyên khả năng đặt lịch, trang mẫu vẫn sạch.
- **Không** photo input, không regenerate (store không có), không lưu thumbs.

### 5.6 Chuyển chế độ

- Hiệu ứng blur/scale ~0.3s như mẫu, tôn trọng reduced motion.
- Agent surface: `AnimatePresence` enter/exit (state nằm ở provider nên unmount an toàn).
- Trang: luôn mount như spec cũ; animate khi hiện lại, **không unmount** để giữ state (booking draft, filter, section mở) và giữ `hidden + inert` ở chế độ Agent.

## 6. Map shadcn

| Khối trong mẫu | shadcn trong `packages/ui` |
|---|---|
| Card dự án/kinh nghiệm/nghiên cứu/học vấn/contact | `Card` (+ `CardHeader`, `CardContent`, `CardFooter`) |
| Tag, status, skill chip | `Badge` (outline) |
| Nút, icon-button, link dự án | `Button` (default/outline/ghost, size sm/icon-sm) |
| Chuyển chế độ | `ToggleGroup` |
| Sidebar, rail, drawer | `Sidebar`, `SidebarProvider`, `SidebarInset`, `SidebarTrigger`, `useSidebar` |
| Avatar người dùng | `Avatar` |
| Composer | `InputGroup` + `InputGroupTextarea` + `InputGroupAddon` + `InputGroupButton` |
| Thread chat | `MessageScroller*`, `Message`, `MessageContent`, `Bubble` |
| Hover ảnh chứng chỉ | `Tooltip` |
| Theme | `ThemeSwitch`, `ThemeToggle` hiện có |
| Đường phân cách | `Separator` |
| kbd, dot-grid, progress bar, reference fan, carousel | Utility + `motion` (không có shadcn tương đương) |

## 7. Điểm lệch có chủ ý so với mẫu

- Không email/phone; **bỏ nút Resume** (PDF chứa liên hệ cá nhân).
- **Brand mark** (call của tôi): icon mạng xã hội tự vẽ bằng SVG path (như `brand-icons.tsx` hiện có, thêm X/LinkedIn/Hugging Face); logo tổ chức trong timeline chứng chỉ dùng `Avatar` chữ viết tắt thay vì `simple-icons` — không thêm dependency cho bản tạm thời.
- Không port glossary/term popover, skill info popover, project modal, photo input, blog/playground links ở sidebar (route không tồn tại), privacy/terms.
- Lời chào agent, starter prompt, follow-up, trạng thái: tiếng Việt của người dùng, không lấy nội dung mẫu.
- Vẫn một route `/`; không tạo route riêng cho từng section.

## 8. Test và kiểm chứng

- Test mới: sample page render đủ hero + 7 section từ data mẫu; sample sidebar hiện identity + danh sách section; sample agent welcome render và gửi được qua provider; tắt cờ (presentation default) cho lại bề mặt cũ.
- Test cũ của `app-shell` truyền `presentation="default"`, giữ nguyên assertion.
- `pnpm turbo run lint typecheck test build` xanh.
- Thủ công: `pnpm --filter web dev`, so cạnh nhau với mẫu từng tab, light/dark, mobile drawer, rail thu gọn.

## 9. Rủi ro

- **Nội dung/asset cá nhân của người khác được copy tạm** → chỉ nằm trong `public/sample` và `src/data/sample`, phải xoá khi trả lại nội dung thật.
- **Diff lớn** → giữ nguyên bề mặt cũ, chia milestone trong plan.
- **Test app-shell hiện có** → giải bằng prop `presentation`.
- **Trùng lặp code** (mẫu + cũ) → chấp nhận vì mục tiêu là revert.
- **Agent nói về Hồng Thái trong khi trang hiện nội dung mẫu** → người dùng đã chấp nhận ("agent vẫn là của tôi").

## 10. Việc để builder tự quyết

- Khoảng cách/chi tiết nhỏ từng section (canh mắt theo mẫu).
- Có port thêm tương tác phụ nào không (VD tooltip mô tả skill) nếu rẻ và không kéo data mới.
- Cách tách file nhỏ trong `sample/page/*`.
