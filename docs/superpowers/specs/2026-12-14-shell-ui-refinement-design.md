# Thiết kế: Tinh chỉnh shell UI theo repo mẫu

Ngày: 2026-12-14. Trạng thái: **chờ phê duyệt** (chưa viết code).

Spec này **override** `2026-12-14-dual-mode-agent-shell-design.md` §6.2 (header hiện cả hai chế độ) và phần "Agent console hai bề mặt" ở HANDOFF §9. Các quyết định khác của spec cũ (mode là view state, children mounted-hidden ở chế độ Agent, session trong memory, palette tạm) vẫn giữ.

Repo mẫu tham khảo: `C:\Users\hongthai\AppData\Local\Temp\opencode\www.aayanmishra.com` (chỉ để học, không copy code).

## 1. Ý định và lý do

Ba điều người dùng nêu trong hội thoại 14/12/2026:

1. **Header desktop là thừa**: repo mẫu không có header trên desktop. Header của mẫu chỉ là top bar `md:hidden` nằm trong cột main. Danh tính, nav, social và theme nằm trong sidebar trái.
2. **Agent console hiện tại là thừa**: sheet + nút nổi "Agent" + `Ctrl/Cmd+Shift+A` trùng chức năng với ModeSwitch đã có trong shell. Chỉ cần một bề mặt agent.
3. **Shell trông "lạ"**: console dùng shadcn/AI Elements, còn khung shell tự viết Tailwind.

Về điểm 3, người dùng đã đổi quyết định: ban đầu chọn hướng lai C, sau đó chốt **hướng B — shadcn hóa toàn bộ shell**, vì cần tính đồng nhất và dễ quản lý khi monorepo đã có `packages/ui` làm design system.

## 2. Mục tiêu

- Desktop không còn `SiteHeader`; sidebar là bề mặt điều hướng chính (identity, mode switch, session/on-this-page, route nav, social, theme).
- Mobile giữ header gọn `md:hidden` trong cột main: menu, tên, theme toggle, ModeSwitch.
- Footer mảnh, chỉ trong chế độ Trang, đặt cuối vùng scroll nội dung trang (như `classic-view.tsx` của mẫu).
- Bỏ bề mặt console dạng sheet; chỉ còn agent view inline, ModeSwitch là cách chuyển duy nhất.
- **Toàn bộ shell dựng trên component shadcn của `packages/ui`** (thêm component còn thiếu vào package thay vì tự viết).

## 3. Không mục tiêu

- Không đổi route, nội dung trang, model/tool của agent, credentials hay deploy.
- Không đổi palette (vẫn là palette tạm lấy từ mẫu).
- Không thêm ảnh avatar mới (repo chưa có asset ảnh đại diện): `Avatar` dùng fallback monogram chữ cái đầu.
- Không mang saved-answers/rate-limit/end-conversation của mẫu vào.
- Không bỏ WebMCP, policy/confirm, hay `AlertDialog` làm gate duyệt.

## 4. Ràng buộc

- Không hiển thị email/phone trên website (HANDOFF §6). Social chỉ GitHub + Notion (+ link nội bộ).
- Chạy từ `C:\Users\hongthai\portfolio\portfolio`; kiểm tra bằng `pnpm turbo run lint typecheck test build`.
- Thêm component theo `packages/ui/CONTRIBUTING.md`: generate bằng shadcn CLI từ `apps/web`, sửa import `cn` nếu cần, khai báo dependency trong `packages/ui/package.json`, export trong `src/index.ts`, cập nhật `pnpm-lock.yaml`.
- Không sửa style gốc của component `packages/ui` chỉ để phục vụ một chỗ dùng; wrap hoặc truyền `className`.
- Giữ `children` mounted (`hidden` + `inert`) ở chế độ Agent để SEO/ISR và primitive vẫn query được.
- Mode vẫn suy từ pathname khi mở/reload; chuyển tay không đổi URL.

## 5. Phương án đã cân nhắc

| | Cách | Đổi lại | Chọn? |
|---|---|---|---|
| A | Giữ shell tự viết Tailwind, chỉ console dùng shadcn (như hiện tại) | Khớp mẫu nhất nhưng tiếp tục trộn hai idiom | Không |
| B | shadcn hóa toàn bộ shell: thêm `Sidebar`, `Avatar`, `ToggleGroup`… vào `packages/ui`, dựng lại shell trên đó | Đồng nhất và dễ quản lý; mất vài chi tiết animation tự dựng (spring width), phải thêm component/token vào package | **Có** |
| C | Lai có kỷ luật: control từ `packages/ui`, layout/animation viết tay | Cân bằng nhưng vẫn còn hai idiom | Không (đã chọn rồi đổi sang B) |

Người dùng chốt **B**.

## 6. Thiết kế chi tiết

### 6.1 Bổ sung vào `packages/ui`

Generate bằng shadcn CLI (chạy từ `apps/web`, theo CONTRIBUTING):

```powershell
cd apps/web
pnpm dlx shadcn@latest add sidebar avatar toggle-group -y
```

Dự kiến CLI sinh:

- `components/sidebar.tsx`: `SidebarProvider`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarFooter`, `SidebarGroup`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`, `SidebarMenuAction`, `SidebarRail`, `SidebarTrigger`, `SidebarInset`, … (kèm `Sheet`, `Tooltip`, `Button`, `Input`, `Separator` đã có).
- `components/avatar.tsx`: `Avatar`, `AvatarFallback` (monogram), `AvatarImage` để dành.
- `components/toggle-group.tsx`: segmented control một lựa chọn cho ModeSwitch và ThemeSwitch.
- `components/skeleton.tsx` + `hooks/use-mobile.ts` nếu sidebar cần.
- Token `--sidebar*` thêm vào `packages/ui/src/styles/globals.css`.
- Dependency Base UI thật sự cần (nếu thiếu) vào `packages/ui/package.json`, rồi `pnpm install`.
- Export trong `packages/ui/src/index.ts`; test theo CONTRIBUTING.

### 6.2 Kiến trúc shell

`AppShell` bọc nội dung trong `SidebarProvider` (thay cho state `collapsed` + listener `Ctrl/Cmd+B` tự viết; provider đã có shortcut này). Cấu trúc:

```
SidebarProvider
├── Sidebar (desktop + mobile sheet, collapsible="icon")
│   ├── SidebarHeader        # identity
│   ├── (ModeSwitch)
│   ├── SidebarContent       # sessions (agent) | on-this-page (page)
│   ├── SidebarFooter        # nav, social, theme
│   └── SidebarRail
└── main
    ├── mobile header (md:hidden)
    ├── nội dung trang (hidden + inert ở chế độ Agent)
    │   └── SiteFooter (chỉ chế độ Trang)
    └── AgentConsole inline (chỉ chế độ Agent)
```

- Bỏ `MobileDrawer` tự viết: `Sidebar` của shadcn tự dựng sheet mobile.
- Bỏ `motion.aside` co giãn: dùng cơ chế `collapsible="icon"` + `SidebarRail` của shadcn (CSS transition). Đây là trade-off đã chấp nhận: đổi spring tự dựng lấy chuẩn hóa, tooltip, shortcut và hành vi mobile built-in.
- Trạng thái thu gọn do `SidebarProvider` quản (mặc định lưu cookie `sidebar_state`) — chỉ là preference UI, chấp nhận được; không lưu hội thoại.

### 6.3 Sidebar

`apps/web/src/components/sidebar.tsx` chỉ còn phần compose:

1. **SidebarHeader**: `Avatar` (fallback monogram) + tên + role (`profile.role`) + `SidebarTrigger`.
2. **ModeSwitch** (`ToggleGroup`, giữ pill `motion` `layoutId` bên trong item active).
3. **SidebarContent**:
   - Agent: "New chat" + session list dùng `SidebarMenuButton` (`isActive`) và `SidebarMenuAction` cho nút xóa.
   - Trang: "On this page" dùng `SidebarMenuButton`.
4. **SidebarFooter**:
   - route nav `NAV_ITEMS` (`SidebarMenuButton`);
   - social icon GitHub, Notion (`SidebarMenuButton size="sm"` + `Tooltip`, mở tab mới);
   - **ThemeSwitch**: `ToggleGroup` 3 lựa chọn Sáng / Tối / Hệ thống;
   - `Separator` giữa các nhóm.

Không thêm dòng "runs on …" vì chưa có nguồn thông tin chính thức.

### 6.4 Header mobile

`md:hidden`, trong cột main:

- `SidebarTrigger` (mở drawer), `aria-label="Mở menu"` qua prop nếu component cho phép;
- monogram nhỏ + tên (ẩn dưới 400px nếu chật);
- `ml-auto`: `ThemeToggle` hiện có + `ModeSwitch`.

### 6.5 Footer

`SiteFooter` mới, mảnh, chỉ trong chế độ Trang, cuối vùng scroll của `children`:

- `border-t`, `py-8`, `text-xs text-subtle`, `flex flex-wrap items-center justify-between gap-3`;
- trái: `© {YEAR} Phạm Hồng Thái`;
- phải: `Button variant="link"` "Thích hỏi trực tiếp? Chat với agent" → chuyển sang chế độ Agent và focus ô nhập (qua `AgentConsoleProvider`, học pattern `onAskAI` của mẫu).

Bỏ khỏi footer: nav links, external links, CTA đặt lịch (đã chuyển vào sidebar).

### 6.6 Bỏ bề mặt console thừa

- `AgentConsole` chỉ còn bản inline (agent mode). Bỏ `variant`, nhánh `Sheet`, `Sheet*` imports, nút nổi và listener `Ctrl/Cmd+Shift+A`.
- `use-agent-console.tsx`: bỏ state `open`/`setOpen` nếu không còn nơi dùng (kiểm tra WebMCP/commands trước khi xóa).
- `Sheet` vẫn ở `packages/ui` vì `Sidebar` mobile dùng nó.
- Cập nhật/xóa `console-shortcut.test.tsx` và các assert về sheet/nút nổi; giữ test "một instance, đổi mode không reset thread".

### 6.7 Theme

- `ThemeSwitch` mới dùng `ToggleGroup`: `light | dark | system` qua `useTheme()` của next-themes; render sau mount như `ThemeToggle` để tránh hydration mismatch.
- `ThemeToggle` (sun/moon) giữ ở header mobile.
- Không đổi `ThemeProvider`/`ThemeBridge`.

### 6.8 Files dự kiến

```
packages/ui/src/
├── components/sidebar.tsx      # MỚI (CLI)
├── components/avatar.tsx       # MỚI (CLI)
├── components/toggle-group.tsx # MỚI (CLI)
├── components/skeleton.tsx     # MỚI nếu CLI cần
├── hooks/use-mobile.ts         # MỚI nếu CLI cần
├── styles/globals.css          # token --sidebar*
├── index.ts                   # export component mới
└── package.json               # dependency nếu cần

apps/web/src/components/
├── app-shell.tsx              # sửa: SidebarProvider + Sidebar + main
├── sidebar.tsx                # sửa: compose Sidebar* (identity, mode, sessions/sections, footer)
├── site-header.tsx            # sửa: chỉ còn bản mobile
├── site-footer.tsx            # sửa: footer mảnh + nút hỏi agent
├── mode-switch.tsx            # sửa: ToggleGroup + pill layoutId
├── theme-switch.tsx           # MỚI: ToggleGroup Sáng/Tối/Hệ thống
├── theme-toggle.tsx           # giữ
├── agent-console.tsx          # sửa: chỉ inline, bỏ sheet/nút nổi/shortcut
└── agent/use-agent-console.tsx # sửa: bỏ state open nếu không còn dùng
```

### 6.9 Animation còn giữ

- Pill `layoutId` trong ModeSwitch/ThemeSwitch (đây là animation, không phải control).
- Transition blur/scale giữa hai chế độ của view.
- Không giữ spring width của `aside` (đã thay bằng CSS transition của shadcn Sidebar).

## 7. Test và kiểm chứng

- `pnpm turbo run lint typecheck test build`.
- `packages/ui`: test cho component mới theo CONTRIBUTING (`controlled.test.tsx` cho `ToggleGroup`, `ui.test.tsx` cho `Avatar`, test sidebar toggle/shortcut nếu khả thi trong jsdom).
- `apps/web`: cập nhật `layout.test.ts`, `pages.test.tsx`, `agent-console.test.tsx`, `console-shortcut.test.tsx` (xóa/viết lại), test cũ assert `data-collapsed`/`MobileDrawer` phải đổi theo shadcn Sidebar.
- Test mới: `theme-switch.test.tsx` (3 giá trị gọi `setTheme`), `site-footer.test.tsx` (nút chuyển mode agent), header chỉ render ở mobile (assert class `md:hidden`), không còn nút "Agent" nổi.
- Kiểm chứng tay: `pnpm --filter web dev`; desktop không có header; `Ctrl/Cmd+B` vẫn thu gọn/mở sidebar; mobile drawer mở từ header; `/blog` không có nút Agent nổi; chuyển Agent↔Trang không reset hội thoại; footer mảnh chỉ ở chế độ Trang; theme 3 lựa chọn hoạt động.

## 8. Việc để lại cho người lập kế hoạch

- Thứ tự task, chia commit, chiến lược TDD.
- Chi tiết styling từng control (khoảng cách, size) sau khi generate.
- Cách focus ô nhập khi bấm "Chat với agent" từ footer (ref cụ thể).
- Component nào CLI sinh khác kỳ vọng (API Base UI `render` thay vì `asChild`…) sẽ xử lý theo đúng source đã generate.

## 9. Quyết định đã chốt trong thiết kế này (call của tôi, bạn có thể đính chính)

1. Header chỉ còn bản mobile `md:hidden` trong cột main; desktop dựa vào sidebar + theme nổi.
2. Footer mảnh một dòng, bỏ nav/external/CTA khỏi footer.
3. Dùng `ToggleGroup` cho ModeSwitch và ThemeSwitch (thay vì `Tabs`), vẫn giữ pill `layoutId`.
4. Social chỉ GitHub + Notion; identity dùng `Avatar` fallback monogram vì chưa có avatar asset.
5. Chấp nhận mất animation spring width của sidebar để dùng shadcn `Sidebar` chuẩn; rail/collapse/mobile sheet/shortcut `Ctrl/Cmd+B` lấy từ shadcn.
6. Bỏ `open` state của console nếu sau khi bỏ sheet không còn consumer.
