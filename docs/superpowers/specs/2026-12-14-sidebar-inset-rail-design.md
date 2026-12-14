# Thiết kế: Sidebar inset + rail theo mẫu + empty chat

Ngày: 2026-12-14. Trạng thái: **chờ phê duyệt** (chưa viết code).

Nối tiếp `2026-12-14-shell-ui-refinement-design.md`. Spec này override phần sidebar/empty chat của spec đó.

Repo mẫu: `C:\Users\hongthai\AppData\Local\Temp\opencode\www.aayanmishra.com` (chỉ học, không copy code).

## 1. Ý định và lý do

Người dùng test shell và nêu 5 điểm chưa giống repo mẫu:

1. Empty chat trình bày chưa giống mẫu.
2. Sidebar lúc thu gọn trông không giống mẫu.
3. Bỏ strip `SidebarRail`, làm theo cách mẫu trình bày.
4. Sidebar đang trông như "inset" nhưng lại tô trắng — inset đúng nghĩa phải để nội dung chính nổi lên.
5. Kiểm tra lại kích thước sidebar.

Đã chốt trong hội thoại: **phương án 1B** (inset thật). Với mục 2–3, người dùng giao mình quyết; mình chọn theo mẫu: ô nhập nằm trong cụm giữa khi thread rỗng, rail 64px như mẫu và thêm icon cho nav.

## 2. Mục tiêu

- `Sidebar` dùng `variant="inset"`: frame `background`, cột nội dung chính là card `surface` nổi (rounded, border, shadow).
- Kích thước khớp mẫu: **272px** mở rộng, **64px** rail, **300px** drawer mobile.
- Bỏ `SidebarRail` strip; khi thu gọn hiển thị rail nội dung riêng như mẫu: expand, divider, 2 nút mode có pill, New chat (agent mode), spacer, Blog, ThemeToggle, Avatar.
- Empty chat: toàn bộ cụm (Mark, tiêu đề lớn, mô tả, ô nhập, starter cards, hint) căn giữa; có tin nhắn thì ô nhập ghim đáy.
- Thêm icon cho từng `NAV_ITEM` để collapsed nav không còn nút rỗng.

## 3. Không mục tiêu

- Không đổi logic agent/model/tool, không đổi route.
- Không thêm dependency.
- Không đổi palette ngoài việc map `--sidebar` sang token có sẵn.
- Không đổi header mobile, footer, status row trong thread.
- Không copy avatar/nội dung của mẫu (repo không có avatar asset → vẫn dùng monogram fallback).

## 4. Ràng buộc

- Import `packages/ui` qua subpath; monochrome tokens; không email/phone.
- Một `AgentConsoleProvider`; thread không reset khi đổi mode.
- Test web + ui, lint, typecheck xanh; CI `pnpm turbo run lint typecheck test build`.

## 5. Phương án đã cân nhắc

| | Cách | Đổi lại | Chọn? |
|---|---|---|---|
| 1A | Không inset: sidebar cùng nền background, border-r như mẫu | Đơn giản, nhưng người dùng muốn nội dung chính nổi | Không |
| 1B | Inset thật: frame background, nội dung chính là card surface nổi | Đúng ngữ nghĩa inset người dùng mong | **Có** |

## 6. Thiết kế chi tiết

### 6.1 Variant inset và màu

- `<SidebarRoot variant="inset" collapsible="icon">`.
- Token `--sidebar: var(--background)` (frame cùng nền trang, không tô trắng). `SidebarInset` truyền `className="... bg-surface"` để card nội dung nổi trên frame; thêm viền theo border token nếu shadcn chưa có (`md:peer-data-[variant=inset]:border`).
- Wrapper của provider giữ `bg-background`; mobile sheet dùng `bg-sidebar` = background.

### 6.2 Kích thước

Sửa constant trong `packages/ui/src/components/sidebar.tsx` (một nguồn sự thật, dùng cả desktop lẫn mobile):

- `SIDEBAR_WIDTH = "17rem"` (272px)
- `SIDEBAR_WIDTH_ICON = "4rem"` (64px)
- `SIDEBAR_WIDTH_MOBILE = "18.75rem"` (300px)

Kiểm tra sau khi đổi: tên dài truncate đúng, mode switch vừa 272px, rail 64px không tràn.

### 6.3 Rail thay `SidebarRail`

- Xóa `<SidebarRail />`.
- Trong `apps/web/src/components/sidebar.tsx`, đọc `const { state, toggleSidebar } = useSidebar()`; nếu `state === 'collapsed'` render rail, ngược lại render panel như hiện tại:

```
Rail: [expand] ─ [ModeSwitch icon + pill] [New chat nếu agent] … [Blog] [ThemeToggle] [Avatar]
```

- Rail dùng `motion` pill `layoutId="rail-pill"` cho nút mode đang active.
- Panel mở rộng giữ nguyên header/mode/content/footer.

### 6.4 Icon cho nav

- Map `Record<string, LucideIcon>` trong `sidebar.tsx` (không thêm field React vào `navigation.ts`): `/` House, `/experience` Briefcase, `/blog` NotebookPen, `/book` CalendarDays, `/how-it-works` CircleHelp.
- Dùng icon trong `SidebarMenuButton` (panel) và rail/collapsed.
- Nav active dùng prefix cho route con (`item.href !== '/' && pathname.startsWith(item.href)`), để Blog active ở `/blog/[slug]`.

### 6.5 Empty chat

- Bỏ `Card`/`CardContent` ngoài của `AgentConsole` inline (mẫu không có card lồng trong card); console là cột `flex h-full min-h-0 flex-col`.
- `AgentWelcome` nhận `children` (ô nhập) và render trong cụm giữa sau phần mô tả:
  - `Mark size-16` + `h1 text-3xl font-semibold tracking-tight` + mô tả `text-[15px] leading-6 text-muted-foreground`;
  - ô nhập bọc `w-full max-w-2xl`;
  - starter cards styled như mẫu: `rounded-xl border border-border bg-surface/50 px-3.5 py-3 text-left text-sm ... hover:bg-surface`;
  - hint cuối: `Press / to type · ⌘B to toggle the sidebar` với `kbd` styled.
- `AgentConsole`: thread rỗng → `AgentWelcome` chứa `AgentPromptInput`; thread có nội dung → `ChatView` + `Separator` + `AgentPromptInput` ghim đáy.

### 6.6 Files dự kiến

```
packages/ui/src/components/sidebar.tsx        # constants 272/64/300
packages/ui/src/styles/globals.css            # --sidebar: var(--background)
apps/web/src/components/sidebar.tsx           # inset, rail riêng, nav icons, prefix active
apps/web/src/components/app-shell.tsx         # inset token/class nếu cần
apps/web/src/components/agent-console.tsx     # bỏ Card, tách empty vs có thread
apps/web/src/components/agent/agent-welcome.tsx  # children + typography + hint
apps/web/tests/{sidebar-rail,agent-welcome,app-shell,agent-console}.test.*  # cập nhật/mới
```

### 6.7 Test

- `sidebar-rail.test.tsx` (mới): sau `Ctrl+B`, rail vẫn có ModeSwitch (Agent/Trang), ThemeSwitch (Sáng/Tối/Hệ thống), Avatar fallback, New chat; panel header ẩn.
- `agent-welcome.test.tsx`: ô nhập nằm trong welcome container; hint `⌘B` có mặt; starter prompt gọi `onSubmit`.
- `app-shell.test.tsx`: cập nhật query nếu rail tạo thêm ModeSwitch instance (scope theo container).
- `agent-console.test.tsx`: empty state vẫn có prompt input; có thread thì ChatView + input.
- `pnpm turbo run lint typecheck test build`.

## 7. Quyết định đã chốt (call của tôi, bạn có thể đính chính)

1. Inset thật (1B), `--sidebar` = background, card nội dung = surface.
2. Kích thước sửa ở constant của `packages/ui` (272/64/300), không truyền inline style rải rác.
3. Rail là tree riêng khi `state === 'collapsed'`, giống mẫu, không dùng `SidebarRail`.
4. Nav icon map trong app, không đổi shape dữ liệu `navigation.ts`.
5. Empty chat: ô nhập nằm trong cụm giữa; có thread thì ghim đáy.
