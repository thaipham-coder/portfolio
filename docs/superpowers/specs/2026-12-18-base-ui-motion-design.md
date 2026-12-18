# Thiết kế: Motion cho Base UI primitives trong packages/ui

Ngày: 2026-12-18 · Trạng thái: **đã triển khai pilot** · Hướng đã chọn: **A — pilot rồi rollout**

## 1. Bối cảnh và hiện trạng đã xác minh

1. `packages/ui` (`@thaipham-coder/ui` v0.2.0) dựng trên `@base-ui/react` ^1.9.0 + `@shadcn/react`, Tailwind 4. **Chưa có dependency `motion`** (chỉ có class CSS `motion-reduce` ở `trace.tsx:62` và `globals.css:98`, không phải thư viện Motion).
2. Các overlay hiện animate enter/exit **bằng CSS Tailwind** theo data attributes của Base UI: `dialog.tsx` (`data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95`, `data-closed:animate-out …`) và `tooltip.tsx:52` tương tự. Motion vào đây vì thế là **nâng cấp** (spring, orchestration, exit có kiểm soát), không phải để có animation lần đầu.
3. `apps/web` đã có `motion` ^15.0.2; toàn bộ chỗ dùng Motion nằm trong app (`src/components/sample/*`, `theme-switch.tsx`, `message-animations.ts`). `packages/ui` là workspace dependency của web.
4. `packages/ui` export qua `src/index.ts` và `exports` map (`./components/*`, `./lib/*`, `./hooks/*`); build bằng `tsc -p tsconfig.build.json` + script rewrite import. Test: vitest + testing-library + jsdom (`tests/*.test.tsx`); nhiều test đang assert đồng bộ việc mount/unmount (vd `controlled.test.tsx:56`).
5. `Dialog.Portal` và `Tooltip.Portal` của Base UI 1.9 đều có prop `keepMounted` (đã kiểm tra type definitions trong `node_modules`) → recipe exit animation trong docs Motion áp dụng được cho cả hai.
6. Motion Codex: có docs `motion://docs/react/base-ui`; các example Base UI (Accordion, Progress, Select, Tooltip, Radio; Command palette Motion UI) có source cần Motion+ nên chỉ dùng demo công khai làm tham chiếu.

## 2. Định nghĩa “xong”

- `motion` là **peerDependency** của `packages/ui`; web không phải cài thêm gì (đã có ^15.0.2).
- `Dialog` và `Tooltip` chuyển enter/exit sang Motion; API export hiện tại giữ nguyên (`Dialog`, `Dialog.Content`, `TooltipContent`… không đổi cách dùng).
- Có module presets dùng chung trong `packages/ui` và tôn trọng `prefers-reduced-motion`.
- Test cũ xanh; có test mới cho mở/đóng của 2 component pilot.
- `pnpm turbo run lint typecheck test build` xanh.
- Pattern pilot được ghi lại ngắn gọn (trong spec này) để rollout component tiếp theo không phải quyết định lại.
- Rollout sau pilot là các đợt riêng, mỗi component một PR: dropdown-menu, select, hover-card, sheet, alert-dialog, tabs, toggle-group, collapsible.

## 3. Mục tiêu / Không phải mục tiêu / Anti-goals

**Mục tiêu**

- Nâng animation của Base UI primitives bằng Motion: spring, exit do `AnimatePresence` điều khiển, có thể orchestrate (overlay fade + popup scale).
- Presets là một nguồn sự thật trong `packages/ui` để mọi consumer có animation đồng nhất.
- Không đổi API công khai của component.

**Không phải mục tiêu**

- Không đụng animation cấp trang trong `apps/web` (page transitions, scroll, shared layout của trang giữ nguyên ở app).
- Không dùng Motion UI / Motion+ components.
- Không đổi visual design (màu, spacing, layout) của component.
- Không thêm `motion` vào `blog`/`scheduling`.

**Anti-goals** (thành công kỹ thuật nhưng vẫn fail)

- Web phải tự bọc lại Base UI components để có animation → design system mất vai trò.
- Một element vừa chạy CSS animation vừa chạy Motion → double animation; phải xóa CSS classes của component đã chuyển.
- `motion` bị bundle vào `dist` thay vì external qua peer dep.
- Breaking change: consumer/test phải sửa cách dùng component.

## 4. Ràng buộc

- React 19, Base UI ^1.9, Motion ^15, Tailwind 4, pnpm workspace, build bằng tsc (không bundler).
- API công khai của components không đổi.
- Style code hiện tại của `packages/ui`: function component, `cn`, không dấu chấm phẩy.
- Test của `packages/ui` chạy trong jsdom.

## 5. Các hướng đã cân nhắc

- **A. Pilot rồi rollout (đã chọn):** Dialog + Tooltip trước, chốt pattern, rồi các component khác theo đợt. Đánh đổi: chậm hơn big bang nhưng pattern được kiểm chứng trước khi nhân ra 10+ component; mỗi đợt là PR nhỏ, dễ rollback.
- **B. Motion hóa toàn bộ ngay:** loại vì nhiều API phải refactor (hoist open, keepMounted), khó test trong jsdom, rủi ro regression trên toàn design system cùng lúc.
- **C. Hybrid tối thiểu:** giữ CSS enter/exit, chỉ thêm Motion cho layout/shared layout/drag. Loại vì tạo hai hệ animation song song, khó đồng bộ và không giải quyết exit animation có orchestration.

## 6. Thiết kế chi tiết

### 6.1 Dependency

- `packages/ui/package.json`: thêm `"motion": "^15.0.2"` vào `peerDependencies` (ngang hàng react/react-dom) và cùng range vào `devDependencies` (để build/test/typecheck chạy trong package).
- Không thêm vào `dependencies` để tránh hai bản motion trong node_modules của consumer.
- `apps/web` đã thỏa peer dep, không đổi gì.

### 6.2 Module presets

`packages/ui/src/lib/motion.ts` (đã có `exports` cho `./lib/*`):

- Variants: `overlayVariants` (opacity), `popupVariants` (opacity + scale, giữ origin theo `--transform-origin` của Base UI).
- Transitions: `overlayTransition` (tween ngắn), `popupTransition` (spring có thể cấu hình).
- Hook `useMotionPresets()` trả presets đã điều chỉnh theo `useReducedMotion()`: khi reduced → chỉ opacity, duration 0.

### 6.3 Dialog

- `DialogRoot` theo dõi `open` (controlled/uncontrolled, tự quản lý khi không có prop `open` — cùng semantics với Base UI) và cấp qua context nội bộ.
- `DialogContent`:
  - `AnimatePresence` bọc `DialogPortal` với `keepMounted`.
  - `Backdrop` và `Popup` dùng `render={<motion.div variants={…} />}`.
  - Khi `open=false`: exit chạy xong mới unmount (do `AnimatePresence`).
- Xóa các class CSS animation tương ứng trong `dialog.tsx`.
- API/export giữ nguyên.

### 6.4 Tooltip

- Wrapper `Tooltip` theo dõi open như Dialog (controlled/uncontrolled).
- `TooltipContent`: `AnimatePresence` + `Tooltip.Portal keepMounted`; `Popup` qua `render` prop là `motion.div` với fade/scale + origin.
- Xóa CSS animation classes tương ứng ở `tooltip.tsx`.

### 6.5 Reduced motion

- Dùng `useReducedMotion()` của Motion trong từng component animate; **không** dùng `MotionConfig` toàn cục trong library (consumer có thể có `MotionConfig` riêng — tránh rò rỉ provider).
- Khi reduced: không scale/spring, chỉ fade ngắn hoặc instant.

### 6.6 Test

- Giữ các test hiện có; chỗ assert đồng bộ việc unmount đổi sang `waitForElementToBeRemoved` hoặc mock reduced motion để exit về 0ms.
- Test mới cho Dialog và Tooltip: mở → nội dung có role/tên; đóng → `onOpenChange` được gọi và nội dung biến mất (await); reduced motion → biến mất ngay.
- jsdom không chạy layout/hover thật: tooltip test qua controlled `open` prop.
- Không test timing/spring cụ thể — chỉ test hành vi.

### 6.7 Rollout (sau khi pilot được duyệt)

Thứ tự đề xuất: `dropdown-menu` → `select` → `hover-card` → `sheet` → `alert-dialog` → `tabs` (layout indicator) → `toggle-group` → `collapsible`. Mỗi đợt checklist: render prop, exit, xóa CSS, reduced motion, test.

## 7. Rủi ro và đối sách

- **Motion exit không chạy trong jsdom** → test theo reduced motion hoặc `waitFor`; không assert timing.
- **Base UI `render` prop merge props/ref** → kiểm tra event handler và ref vẫn hoạt động (focus, aria); test hiện có bắt được phần lớn.
- **Cảm giác animation khác CSS cũ** → giữ gần với CSS hiện tại ở pilot, tinh chỉnh sau.
- **`keepMounted` giữ DOM** → aria-hidden/focus của Base UI khi closed phải vẫn đúng; test xác nhận.
- **Version drift** → peer range `^15`.

## 8. Còn để builder quyết

- Spring cụ thể (stiffness/damping) cho popup.
- Có cần prop `animate?: boolean` để tắt animation theo component không (mặc định không thêm; chỉ thêm nếu consumer cần).
- Có giữ CSS exit cho tooltip nếu Motion gây nhấp nháy không.

## 9. Pilot pattern đã chốt (dùng cho rollout)

Đã kiểm chứng qua Dialog + Tooltip; mỗi component tiếp theo lặp lại đúng các bước sau:

1. **Dependency:** `motion` là peerDependency + devDependency của `packages/ui` (range khớp bản web dùng); không thêm vào `dependencies`.
2. **Presets:** dùng `useMotionPresets()` (`src/lib/motion.ts`) cho variants/transitions; không tạo variants cục bộ nếu presets đã có. Object presets là hằng module-level (reference ổn định giữa các render).
3. **Root wrapper mirror `open`:** destructure `open`, `defaultOpen`, `onOpenChange`; `open = openProp ?? uncontrolledOpen`.
4. **`onOpenChange`:** gọi handler của consumer TRƯỚC, rồi mới cập nhật state nội bộ và chỉ khi `!details.isCanceled` (để `details.cancel()` còn tác dụng).
5. **Content:** `AnimatePresence` bọc `Portal keepMounted`, render có điều kiện theo `open`; motion gắn vào **chính** Popup/Backdrop qua `render` prop (không bọc wrapper con) vì Base UI dò animation bằng `element.getAnimations()` trên popup ref.
6. **Exit animation** chỉ animate `opacity`/`transform`/`filter`/`clipPath` (hardware-accelerated) để `getAnimations()` thấy được.
7. **Transform props của Motion** (`x`, `y`, `scale`…) đặt trong `style` (Motion 15 gom chúng vào `MotionStyle`), không phải prop top-level.
8. **Xoá toàn bộ CSS animation classes** của component đã chuyển (tránh double animation).
9. **Reduced motion:** chỉ qua `useReducedMotion()` trong presets; không dùng `MotionConfig` toàn cục.
10. **Test tối thiểu:** controlled giữ open, `defaultOpen`, content còn trong DOM lúc exit, reduced motion gỡ ngay, nested đóng con không mất cha, mở lại giữa lúc exit, `details.cancel()` chặn đóng.
