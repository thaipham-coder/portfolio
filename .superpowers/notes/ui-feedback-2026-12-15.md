# UI feedback từ phiên test 2026-12-15

Người dùng note trong lúc test shell shadcn (chưa triển khai):

1. **ModeSwitch trong sidebar: full chiều rộng như repo mẫu.** ✅ ĐÃ LÀM
   Mẫu: switch nằm trong container `px-3`, `grid grid-cols-2`, không width riêng → full width.
   Chỉ bản mobile ở header bị bọc `w-[164px]`.
   Đã thêm `w-full` vào root `ToggleGroup` (`mode-switch.tsx`); header vẫn 164px nhờ wrapper.

2. **Gom mọi trang nội dung thành section trong tab Trang.** ✅ ĐÃ LÀM
   Phương án A: một route `/`, mọi nội dung là section inline trong tab Trang; `/go` và `site-nav` điều hướng theo section id, chi tiết mở accordion, nội dung phát hành qua `/llms.txt` và tool MCP `navigate_section`.

3. **Bỏ nút light/dark ở vùng nội dung chính.** ✅ ĐÃ LÀM
   Đã xóa `ThemeToggle` nổi góc phải desktop trong `app-shell.tsx`. Theme vẫn đổi được ở sidebar (ThemeSwitch) và header mobile.

4. **SidebarFooter.** ✅ ĐÃ LÀM
   - GitHub/Notion dùng icon thương hiệu thật trong `apps/web/src/components/brand-icons.tsx` (`GithubIcon` outline, `NotionIcon` trang có chữ N) vì lucide-react 1.91 đã bỏ brand icons.
   - Thêm dòng credit: "Giao diện xây dựng bởi shadcn/ui và Vercel" với link https://ui.shadcn.com và https://vercel.com.
