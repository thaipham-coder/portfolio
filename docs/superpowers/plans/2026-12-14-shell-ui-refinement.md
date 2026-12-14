# Shell UI Refinement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng lại shell của portfolio trên design system `packages/ui` (shadcn base-nova): bỏ header desktop, chuyển nav/social/theme vào sidebar, footer mảnh chỉ ở chế độ Trang, và bỏ bề mặt Agent console dạng sheet.

**Architecture:** `AppShell` bọc `SidebarProvider` + `Sidebar` + `SidebarInset`. `Sidebar` compose từ các part của shadcn `sidebar` (header/content/footer/rail) do `packages/ui` sở hữu; mobile dùng sheet built-in của Sidebar. Mode `agent | page` vẫn là view state suy từ pathname do `AppShell` giữ. `AgentConsole` chỉ còn bản inline trong chế độ Agent, dùng chung một `AgentConsoleProvider`.

**Tech Stack:** Next.js 16 App Router, React 19, Base UI + shadcn (style `base-nova`), Tailwind v4, motion, next-themes, Vitest + Testing Library, pnpm/Turborepo.

**Spec:** `docs/superpowers/specs/2026-12-14-shell-ui-refinement-design.md`

## Global Constraints

- Không hiển thị email/phone trên website; social chỉ GitHub và Notion (HANDOFF §6).
- Chạy mọi lệnh từ `C:\Users\hongthai\portfolio\portfolio`. Lệnh CI đúng: `pnpm turbo run lint typecheck test build`.
- Không đổi deploy, credentials, DNS, Vercel, `.github/workflows/*` (HANDOFF §4–5).
- Một `AgentConsoleProvider` duy nhất; thread không reset khi đổi mode. Nội dung trang vẫn mount ở chế độ Agent (`hidden` + `inert`).
- Mode suy từ pathname khi mở/reload; chuyển tay không đổi URL.
- `packages/ui`: import theo subpath `@thaipham-coder/ui/components/...`, không import `@ui-sdk/*`; dependency mới phải khai ở `packages/ui/package.json` và cập nhật `pnpm-lock.yaml` (CI `--frozen-lockfile`).
- Không sửa style gốc của component `packages/ui` để phục vụ một chỗ dùng; wrap hoặc truyền `className`.
- Palette là tạm thời monochrome: chỉ đổi token trong block `:root`/`.dark` của `packages/ui/src/styles/globals.css`.
- Giữ `apps/web/AGENTS.md` (Next tự tạo lại).
- Repo Git SHA-256: clone bằng `git clone`, workflow dùng `actions/checkout@v6` (không đụng vào trong plan này).

## Review Focus

Năm kiểu lỗi dễ xảy ra với người dùng thật, mỗi dòng đều có test ở task tương ứng:

1. **Hai ModeSwitch cùng tồn tại trong DOM** (header mobile + sidebar): bấm một cái thì cái còn lại phải cùng trạng thái `aria-pressed`. (Task 6)
2. **Ctrl+B khi focus đang ở ô nhập lệnh**: phím vẫn phải toggle sidebar như mẫu, không bị form/textarea nuốt. (Task 6)
3. **Drawer mobile**: chỉ một drawer, mở bằng trigger ở header, đóng bằng nút Close của sheet, không bị double-render. (Task 6)
4. **Nút "Chat với agent" ở footer**: phải chuyển sang chế độ Agent và focus ngay ô nhập. (Task 7)
5. **Sidebar thu gọn (icon rail)**: nav/social/theme vẫn phải có accessible name (tooltip/text ẩn bằng CSS vẫn còn trong DOM), không biến mất. (Task 6)

---

### Task 1: `ToggleGroup` trong `packages/ui`

**Files:**
- Create: `packages/ui/src/components/toggle-group.tsx` (shadcn CLI sinh)
- Modify: `packages/ui/src/index.ts`
- Test: `packages/ui/tests/controlled.test.tsx`

**Interfaces:**
- Consumes: `@base-ui/react/toggle-group` (đã nằm trong dependency `@base-ui/react` của `packages/ui`).
- Produces: `ToggleGroup`, `ToggleGroupItem` từ `@thaipham-coder/ui/components/toggle-group`. `ToggleGroup` nhận `value?: readonly string[]`, `onValueChange?: (value: string[], eventDetails) => void` (Base UI, default `multiple=false`); item nhận `value: string`.

- [ ] **Step 1: Viết test fail trước**

Thêm import `ToggleGroup, ToggleGroupItem` vào danh sách import từ `'../src'` trong `packages/ui/tests/controlled.test.tsx`, rồi thêm:

```tsx
it('ToggleGroup: single-select controlled + onValueChange', () => {
  const onValueChange = vi.fn();
  render(
    <ToggleGroup aria-label="Chế độ" value={['agent']} onValueChange={onValueChange}>
      <ToggleGroupItem value="agent">Agent</ToggleGroupItem>
      <ToggleGroupItem value="page">Trang</ToggleGroupItem>
    </ToggleGroup>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Trang' }));
  expect(onValueChange).toHaveBeenCalledWith(['page'], expect.anything());
  expect(screen.getByRole('button', { name: 'Agent' }).getAttribute('aria-pressed')).toBe('true');
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter @thaipham-coder/ui test -- tests/controlled.test.tsx`
Expected: FAIL vì `ToggleGroup` chưa được export.

- [ ] **Step 3: Generate component bằng shadcn CLI**

Run (từ `apps/web` để CLI đọc `apps/web/components.json`):

```powershell
cd apps/web
pnpm dlx shadcn@latest add toggle-group -y
```

- [ ] **Step 4: Sửa output theo CONTRIBUTING**

- Import `cn` phải là `@thaipham-coder/ui/lib/utils` (CLI có thể ghi sai).
- Giữ self-reference dạng `@thaipham-coder/ui/components/...`.
- Nếu CLI thêm dependency, khai nó trong `packages/ui/package.json` rồi `pnpm install` từ monorepo root.

- [ ] **Step 5: Export trong `packages/ui/src/index.ts`**

Thêm đúng tên component sinh ra (ví dụ):

```ts
export { ToggleGroup, ToggleGroupItem } from './components/toggle-group.js';
```

- [ ] **Step 6: Chạy lại test**

Run: `pnpm --filter @thaipham-coder/ui test -- tests/controlled.test.tsx`
Expected: PASS.

- [ ] **Step 7: Typecheck package**

Run: `pnpm --filter @thaipham-coder/ui typecheck`
Expected: không lỗi.

- [ ] **Step 8: Commit**

Từ `C:\Users\hongthai\portfolio`:

```bash
git add packages/ui apps/web
git commit -m "feat(ui): add toggle-group"
```

---

### Task 2: `Avatar` trong `packages/ui`

**Files:**
- Create: `packages/ui/src/components/avatar.tsx` (shadcn CLI sinh)
- Modify: `packages/ui/src/index.ts`
- Test: `packages/ui/tests/ui.test.tsx`

**Interfaces:**
- Consumes: `@base-ui/react/avatar`.
- Produces: `Avatar`, `AvatarImage`, `AvatarFallback` từ `@thaipham-coder/ui/components/avatar`.

- [ ] **Step 1: Viết test fail trước**

Thêm `Avatar, AvatarFallback` vào import từ `'../src'` trong `packages/ui/tests/ui.test.tsx`, rồi thêm:

```tsx
describe('Avatar', () => {
  it('hiện fallback khi không có ảnh', () => {
    const html = renderToStaticMarkup(
      <Avatar>
        <AvatarFallback>PT</AvatarFallback>
      </Avatar>,
    );
    expect(html).toContain('PT');
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter @thaipham-coder/ui test -- tests/ui.test.tsx`
Expected: FAIL vì thiếu export.

- [ ] **Step 3: Generate component**

```powershell
cd apps/web
pnpm dlx shadcn@latest add avatar -y
```

- [ ] **Step 4: Sửa output theo CONTRIBUTING**

Như Task 1 Step 4 (import `cn`, self-reference, dependency).

- [ ] **Step 5: Export**

```ts
export { Avatar, AvatarFallback, AvatarImage } from './components/avatar.js';
```

- [ ] **Step 6: Chạy lại test**

Run: `pnpm --filter @thaipham-coder/ui test -- tests/ui.test.tsx`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add packages/ui apps/web
git commit -m "feat(ui): add avatar"
```

---

### Task 3: `Sidebar` + token sidebar trong `packages/ui`

**Files:**
- Create: `packages/ui/src/components/sidebar.tsx`, `packages/ui/src/components/skeleton.tsx`, `packages/ui/src/hooks/use-mobile.ts` (CLI sinh; chuyển hook về đúng package)
- Modify: `packages/ui/src/styles/globals.css`, `packages/ui/src/index.ts`, `packages/ui/package.json`
- Test: `packages/ui/tests/sidebar.test.tsx` (mới)

**Interfaces:**
- Consumes: `Sheet`, `Tooltip`, `Button`, `Input`, `Separator`, `Skeleton` nội bộ package.
- Produces:
  - Từ `@thaipham-coder/ui/components/sidebar`: `SidebarProvider`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarFooter`, `SidebarGroup`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`, `SidebarMenuAction`, `SidebarRail`, `SidebarTrigger`, `SidebarInset`, `useSidebar` (hook trả ít nhất `{ state, open, setOpen, openMobile, setOpenMobile, isMobile, toggleSidebar }`).
  - Từ `@thaipham-coder/ui/hooks/use-mobile`: `useIsMobile`.

- [ ] **Step 1: Viết test fail trước**

Tạo `packages/ui/tests/sidebar.test.tsx`:

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Sidebar, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from '../src';

beforeEach(() => {
  document.cookie = 'sidebar_state=; Max-Age=0; path=/';
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('Ctrl+B thu gọn rồi mở lại sidebar', () => {
  render(
    <SidebarProvider>
      <Sidebar>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton>Trang</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </Sidebar>
    </SidebarProvider>,
  );
  // `data-state` nằm trên root Sidebar desktop, không phải wrapper.
  const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  expect(sidebar.getAttribute('data-state')).toBe('expanded');
  fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  expect(sidebar.getAttribute('data-state')).toBe('collapsed');
  fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  expect(sidebar.getAttribute('data-state')).toBe('expanded');
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter @thaipham-coder/ui test -- tests/sidebar.test.tsx`
Expected: FAIL vì chưa có `Sidebar`/`SidebarProvider` export.

- [ ] **Step 3: Generate sidebar**

```powershell
cd apps/web
pnpm dlx shadcn@latest add sidebar -y
```

Expected: CLI ghi `sidebar.tsx` (và có thể `skeleton.tsx`) vào `packages/ui/src/components/`, cùng `use-mobile` hook.

- [ ] **Step 4: Đưa hook về `packages/ui`**

Nếu CLI ghi hook vào `apps/web/src/hooks/use-mobile.ts`:
- chuyển file thành `packages/ui/src/hooks/use-mobile.ts`;
- sửa import trong `sidebar.tsx` từ `@/hooks/use-mobile` thành `@thaipham-coder/ui/hooks/use-mobile`;
- xóa file ở `apps/web` nếu không còn ai dùng.

- [ ] **Step 5: Thêm token sidebar vào `globals.css`**

Trong cả `:root` và `.dark` (giá trị map sang token monochrome hiện có, không hardcode màu mới):

```css
--sidebar: var(--surface);
--sidebar-foreground: var(--foreground);
--sidebar-primary: var(--foreground);
--sidebar-primary-foreground: var(--background);
--sidebar-accent: var(--muted);
--sidebar-accent-foreground: var(--foreground);
--sidebar-border: var(--border);
--sidebar-ring: var(--ring);
```

Và trong block `@theme inline` thêm mapping tương ứng:

```css
--color-sidebar: var(--sidebar);
--color-sidebar-foreground: var(--sidebar-foreground);
--color-sidebar-primary: var(--sidebar-primary);
--color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
--color-sidebar-accent: var(--sidebar-accent);
--color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
--color-sidebar-border: var(--sidebar-border);
--color-sidebar-ring: var(--sidebar-ring);
```

- [ ] **Step 6: Sửa output + export**

- Import `cn` → `@thaipham-coder/ui/lib/utils`; self-reference giữ dạng `@thaipham-coder/ui/components/...`.
- Export toàn bộ part trong `packages/ui/src/index.ts` (giữ thứ tự alphabet), ví dụ:

```ts
export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from './components/sidebar.js';
export { Skeleton } from './components/skeleton.js';
```

- [ ] **Step 7: Chạy test**

Run: `pnpm --filter @thaipham-coder/ui test -- tests/sidebar.test.tsx`
Expected: PASS.

- [ ] **Step 8: Chạy toàn bộ test + typecheck package**

Run: `pnpm --filter @thaipham-coder/ui test` → PASS
Run: `pnpm --filter @thaipham-coder/ui typecheck` → không lỗi.

- [ ] **Step 9: Commit**

```bash
git add packages/ui apps/web pnpm-lock.yaml
git commit -m "feat(ui): add sidebar component and tokens"
```

---

### Task 4: `ModeSwitch` trên `ToggleGroup`

**Files:**
- Modify: `apps/web/src/components/mode-switch.tsx`
- Test: `apps/web/tests/mode-switch.test.tsx` (mới)

**Interfaces:**
- Consumes: `ToggleGroup`, `ToggleGroupItem` từ `@thaipham-coder/ui/components/toggle-group`.
- Produces: giữ nguyên `ModeSwitch({ mode, onChange })` và type `ShellMode = 'agent' | 'page'`.

- [ ] **Step 1: Viết test fail trước**

Tạo `apps/web/tests/mode-switch.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ModeSwitch } from '@/components/mode-switch';

afterEach(cleanup);

it('báo mode mới và phản ánh mode hiện tại', () => {
  const onChange = vi.fn();
  const { rerender } = render(<ModeSwitch mode="agent" onChange={onChange} />);
  expect(screen.getByRole('button', { name: 'Agent' }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: 'Trang' }));
  expect(onChange).toHaveBeenCalledWith('page');
  rerender(<ModeSwitch mode="page" onChange={onChange} />);
  expect(screen.getByRole('button', { name: 'Trang' }).getAttribute('aria-pressed')).toBe('true');
});

it('không bỏ chọn khi bấm lại mode đang active', () => {
  const onChange = vi.fn();
  render(<ModeSwitch mode="agent" onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Agent' }));
  expect(onChange).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/mode-switch.test.tsx`
Expected: FAIL (role hiện tại là `tab`, không phải `button` có `aria-pressed`).

- [ ] **Step 3: Viết lại `mode-switch.tsx`**

Giữ `OPTIONS`, `SPRING`, motion pill `layoutId="mode-pill"`. Root:

```tsx
<ToggleGroup
  aria-label="Chế độ xem"
  value={[mode]}
  onValueChange={(next) => {
    const picked = next[0];
    // Bấm lại item đang chọn trả về []: giữ nguyên mode, đừng để pill biến mất.
    if (picked === 'agent' || picked === 'page') onChange(picked);
  }}
  className="relative grid grid-cols-2 rounded-xl bg-muted p-1 text-[13px]"
>
```

Mỗi item là `ToggleGroupItem value={option.id}` với class cũ (`relative z-10 flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors` + active/muted), pill `motion.span` chỉ render khi `active`.

- [ ] **Step 4: Chạy lại test**

Run: `pnpm --filter web test -- tests/mode-switch.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/mode-switch.tsx apps/web/tests/mode-switch.test.tsx
git commit -m "feat(web): rebuild mode switch on toggle group"
```

---

### Task 5: `ThemeSwitch` ba lựa chọn

**Files:**
- Create: `apps/web/src/components/theme-switch.tsx`
- Test: `apps/web/tests/theme-switch.test.tsx` (mới)

**Interfaces:**
- Consumes: `useTheme()` từ `next-themes`, `ToggleGroup`/`ToggleGroupItem`, icon `Sun`, `Moon`, `Monitor` từ `lucide-react`.
- Produces: `ThemeSwitch()` không props; dùng được trong Sidebar footer.

- [ ] **Step 1: Viết test fail trước**

Tạo `apps/web/tests/theme-switch.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeSwitch } from '@/components/theme-switch';

const setTheme = vi.fn();
vi.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'system', setTheme }),
}));

afterEach(cleanup);

it('chọn ba giá trị gọi setTheme', () => {
  render(<ThemeSwitch />);
  fireEvent.click(screen.getByRole('button', { name: 'Sáng' }));
  expect(setTheme).toHaveBeenCalledWith('light');
  fireEvent.click(screen.getByRole('button', { name: 'Tối' }));
  expect(setTheme).toHaveBeenCalledWith('dark');
  fireEvent.click(screen.getByRole('button', { name: 'Hệ thống' }));
  expect(setTheme).toHaveBeenCalledWith('system');
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/theme-switch.test.tsx`
Expected: FAIL vì chưa có file export.

- [ ] **Step 3: Viết `theme-switch.tsx`**

`'use client'`. Dùng `useTheme()`. Render null trước mount bằng đúng pattern của `theme-toggle.tsx` (`useSyncExternalStore` với server snapshot `false`). Sau mount:

```tsx
<ToggleGroup
  aria-label="Giao diện"
  value={[theme ?? 'system']}
  onValueChange={(next) => {
    const picked = next[0];
    if (picked) setTheme(picked);
  }}
  className="relative grid grid-cols-3 rounded-lg bg-muted p-0.5 text-xs"
>
```

Ba item `light | dark | system`, nhãn lần lượt `Sáng`, `Tối`, `Hệ thống`, icon `Sun`/`Moon`/`Monitor`, pill `motion.span layoutId="theme-pill"` trong item active.

- [ ] **Step 4: Chạy lại test**

Run: `pnpm --filter web test -- tests/theme-switch.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/theme-switch.tsx apps/web/tests/theme-switch.test.tsx
git commit -m "feat(web): add three-way theme switch"
```

---

### Task 6: Dựng lại `AppShell`, `Sidebar`, `SiteHeader` trên shadcn Sidebar

**Files:**
- Modify: `apps/web/src/components/app-shell.tsx`
- Modify: `apps/web/src/components/sidebar.tsx`
- Modify: `apps/web/src/components/site-header.tsx`
- Test: `apps/web/tests/app-shell.test.tsx`, `apps/web/tests/agent-sessions.test.tsx`
- Xóa (nếu không còn consumer): `apps/web/src/lib/use-media-query.ts`

**Interfaces:**
- Consumes: `SidebarProvider`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarFooter`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`, `SidebarMenuAction`, `SidebarRail`, `SidebarTrigger`, `SidebarInset`, `useSidebar` từ packages/ui; `Avatar`/`AvatarFallback`; `ThemeSwitch` (Task 5); `ModeSwitch` (Task 4); `profile` từ `@/data/profile`; `NAV_ITEMS`; `SECTIONS`; `useAgentConsole`.
- Produces:
  - `Sidebar({ mode, onModeChange }: { mode: ShellMode; onModeChange: (mode: ShellMode) => void })` — bỏ hẳn props `collapsed`, `onCollapse`, `onClose` và export `MobileDrawer`.
  - `SiteHeader({ mode, onModeChange })` — bỏ prop `onOpenMenu`.
  - `SessionsList()` giữ nguyên tên (dùng `SidebarMenuButton`).

- [ ] **Step 1: Cập nhật test sang hành vi mới (fail trước)**

Trong `apps/web/tests/app-shell.test.tsx`:
- Giữ 4 test mode đầu (mở Agent ở `/`, chuyển Trang, bật Agent ở route khác, pathname đổi mode). Đổi mọi truy vấn mode switch sang `button` + `aria-pressed` thay cho `tab`/`aria-selected`, và scope theo container: `within(screen.getByRole('banner'))` cho header, `within(document.querySelector('[data-slot="sidebar"]')!)` cho sidebar.
- Test "chuyển sang Trang" bỏ assert `.pb-24` (nút nổi Agent bị xóa, không còn khoảng chừa đáy); chỉ còn assert nội dung hiện và `role="contentinfo"` có mặt.
- Thay test `Ctrl+B thu gọn sidebar` bằng:

```tsx
it('Ctrl+B thu gọn sidebar qua SidebarProvider', () => {
  renderShell();
  const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  expect(sidebar.getAttribute('data-state')).toBe('expanded');
  fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  expect(sidebar.getAttribute('data-state')).toBe('collapsed');
});
```

- Thay hai test drawer bằng một test (lưu ý `useIsMobile` của shadcn đọc `window.innerWidth`, nên phải set trước khi render):

```tsx
it('drawer mobile: một dialog, mở bằng trigger, đóng bằng nút Close', () => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 });
  renderShell();
  fireEvent.click(screen.getByRole('button', { name: 'Mở menu' }));
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});
```

  Trong `beforeEach` đặt lại `Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });`. Đóng bằng `Escape` do Base UI Sheet đảm nhiệm, kiểm tra tay ở Task 9.
- Thêm các test Review Focus:

```tsx
it('hai mode switch (header + sidebar) luôn cùng trạng thái', () => {
  renderShell();
  const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  fireEvent.click(within(sidebar).getByRole('button', { name: 'Trang' }));
  expect(within(screen.getByRole('banner')).getByRole('button', { name: 'Trang' }).getAttribute('aria-pressed')).toBe('true');
});

it('Ctrl+B vẫn toggle khi focus ở ô nhập lệnh', () => {
  renderShell();
  const input = screen.getByLabelText('Lệnh');
  input.focus();
  fireEvent.keyDown(input, { key: 'b', ctrlKey: true });
  expect(document.querySelector('[data-slot="sidebar"]')!.getAttribute('data-state')).toBe('collapsed');
});

it('sidebar thu gọn vẫn giữ accessible name cho nav/social', () => {
  renderShell();
  fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  expect(screen.getByRole('button', { name: 'GitHub' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Kinh nghiem' })).toBeTruthy();
});
```

- Trong `apps/web/tests/agent-sessions.test.tsx`: bọc mọi render trong `SidebarProvider`, bỏ `variant="inline"`, và stub `matchMedia` trước mỗi test (SidebarProvider dùng `useIsMobile`).

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/app-shell.test.tsx tests/agent-sessions.test.tsx`
Expected: FAIL (props/component cũ, role `tab`...).

- [ ] **Step 3: Viết lại `sidebar.tsx`**

Cấu trúc (giữ lại `SessionsList`, thêm `SectionList`):

```tsx
export function Sidebar({ mode, onModeChange }: { mode: ShellMode; onModeChange: (mode: ShellMode) => void }) {
  return (
    <SidebarRoot collapsible="icon">        {/* Sidebar của packages/ui */}
      <SidebarHeader>
        {/* Avatar fallback "PT" + tên + profile.role + nút thu gọn (useSidebar().toggleSidebar) */}
        {/* LayoutGroup id="sidebar-mode" > ModeSwitch */}
      </SidebarHeader>
      <SidebarContent>
        {mode === 'agent' ? <SessionsList /> : <SectionList />}
      </SidebarContent>
      <SidebarFooter>
        {/* SidebarMenu: NAV_ITEMS với SidebarMenuButton render={<Link href />} isActive theo usePathname */}
        {/* Separator + social GitHub/Notion dạng Button ghost icon, aria-label */}
        {/* ThemeSwitch */}
      </SidebarFooter>
      <SidebarRail />
    </SidebarRoot>
  );
}
```

Chi tiết bắt buộc:
- `SessionsList`: `SidebarMenu` → mỗi session là `SidebarMenuItem` với `SidebarMenuButton isActive={id === activeId}` và `SidebarMenuAction` (nút xóa, `aria-label={`Xóa ${title}`}`). "New chat" là `SidebarMenuButton`.
- `SectionList`: `SidebarGroup` + `SidebarGroupLabel` "On this page" + `SidebarMenuButton` gọi `scrollIntoView`; ẩn nếu `SECTIONS[pathname]` không có.
- Social: `Button variant="ghost" size="icon-sm" aria-label="GitHub"` render link `EXTERNAL_LINKS.github` (tương tự Notion). Không email.
- `SidebarMenuButton` dùng API thật của file đã generate (Base UI có thể là `render` prop thay `asChild`).
- Không còn `motion.aside`, không còn `MobileDrawer`.

- [ ] **Step 4: Viết lại `app-shell.tsx`**

- Bỏ state `collapsed`, `mobileOpen` và listener keydown thủ công.
- Giữ state `mode` + `modePathname` như cũ.
- JSX (structure cố định, class canh lại khi chạy thật):

```tsx
<AgentConsoleProvider>
  <SidebarProvider className="h-dvh overflow-hidden">
    <Sidebar mode={mode} onModeChange={setMode} />
    <SidebarInset className="relative min-w-0 overflow-y-auto">
      <SiteHeader mode={mode} onModeChange={setMode} />
      <div className="absolute top-3 right-3 z-30 hidden md:block rounded-xl border border-border bg-surface/80 p-0.5 shadow-sm backdrop-blur">
        <ThemeToggle />
      </div>
      <div data-page-content hidden={mode === 'agent'} inert={mode === 'agent' ? true : undefined} className="flex flex-1 flex-col">
        <Container className="flex-1">{children}</Container>
        <SiteFooter />
      </div>
      {mode === 'agent' ? (
        <div className="absolute inset-0 overflow-y-auto p-4">
          <AgentConsole variant="inline" />
        </div>
      ) : null}
    </SidebarInset>
  </SidebarProvider>
</AgentConsoleProvider>
```

- Bỏ `pb-24` khỏi `Container` (nút nổi Agent sẽ bị xóa ở Task 8; test `.pb-24` được sửa ngay trong task này).
- `AgentConsole` vẫn nhận `variant="inline"` cho tới khi Task 8 bỏ prop này.
- `SiteFooter` tạm giữ API cũ trong task này; Task 7 đổi.

- [ ] **Step 5: Viết lại `site-header.tsx`**

```tsx
<header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 md:hidden">
  <SidebarTrigger aria-label="Mở menu" />
  <span className="min-w-0 flex-1 truncate text-sm font-medium">Phạm Hồng Thái</span>
  <ThemeToggle />
  <div className="w-[164px]">
    <LayoutGroup id="header-mode">
      <ModeSwitch mode={mode} onChange={onModeChange} />
    </LayoutGroup>
  </div>
</header>
```

- Bỏ nav link + logo khỏi header (nav đã ở sidebar).
- Bỏ `useMediaQuery`; nếu `apps/web/src/lib/use-media-query.ts` không còn consumer nào (kiểm tra `grep -r use-media-query apps/web`), xóa file.
- Nếu `SidebarTrigger` tự set `aria-label` sau khi spread props khiến label truyền vào bị ghi đè, thay bằng `Button` + `useSidebar().toggleSidebar` với `aria-label="Mở menu"`.

- [ ] **Step 6: Chạy lại test**

Run: `pnpm --filter web test -- tests/app-shell.test.tsx tests/agent-sessions.test.tsx`
Expected: PASS.

- [ ] **Step 7: Typecheck web**

Run: `pnpm --filter web typecheck`
Expected: không lỗi.

- [ ] **Step 8: Commit**

```bash
git add apps/web
git commit -m "feat(web): rebuild shell on shadcn sidebar"
```

---

### Task 7: Footer mảnh + nút hỏi agent + focus ô nhập

**Files:**
- Modify: `apps/web/src/components/site-footer.tsx`
- Modify: `apps/web/src/components/app-shell.tsx`
- Modify: `apps/web/src/components/agent/use-agent-console.tsx`
- Modify: `apps/web/src/components/agent/prompt-input.tsx`
- Modify: `apps/web/src/components/agent-console.tsx`
- Test: `apps/web/tests/site-footer.test.tsx` (mới), `apps/web/tests/app-shell.test.tsx`

**Interfaces:**
- Produces:
  - `SiteFooter({ onAskAgent }: { onAskAgent: () => void })`.
  - `AgentConsoleStore` thêm `focusPrompt(): void` và `focusToken: number`.
  - `AgentPromptInput` thêm prop `focusToken?: number`.
- Consumes: `Button`, `useTheme` không liên quan; `useAgentConsole`.

- [ ] **Step 1: Viết test fail trước**

Tạo `apps/web/tests/site-footer.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SiteFooter } from '@/components/site-footer';

afterEach(cleanup);

it('hiện copyright và báo onAskAgent khi bấm', () => {
  const onAskAgent = vi.fn();
  render(<SiteFooter onAskAgent={onAskAgent} />);
  expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()}`))).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Chat với agent/ }));
  expect(onAskAgent).toHaveBeenCalled();
});
```

Thêm vào `app-shell.test.tsx`:

```tsx
it('nút footer chuyển sang Agent và focus ô nhập', () => {
  renderShell();
  const wrapper = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  fireEvent.click(within(wrapper).getByRole('button', { name: 'Trang' }));
  fireEvent.click(screen.getByRole('button', { name: /Chat với agent/ }));
  expect(screen.getByLabelText('Lệnh')).toBe(document.activeElement);
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/site-footer.test.tsx tests/app-shell.test.tsx`
Expected: FAIL (SiteFooter chưa nhận prop, chưa có nút).

- [ ] **Step 3: Thêm `focusPrompt`/`focusToken` vào provider**

Trong `use-agent-console.tsx`:
- type `AgentConsoleStore` thêm `focusPrompt(): void; focusToken: number;`
- trong provider: `const [focusToken, setFocusToken] = useState(0);` và `const focusPrompt = () => setFocusToken((token) => token + 1);`
- đưa cả hai vào `store`.

- [ ] **Step 4: Nhận `focusToken` ở prompt input**

Trong `prompt-input.tsx`:
- thêm prop `focusToken?: number`, `const textareaRef = useRef<HTMLTextAreaElement>(null);`
- `useEffect(() => { if (focusToken) textareaRef.current?.focus(); }, [focusToken]);`
- gắn `ref={textareaRef}` vào `InputGroupTextarea`.

Trong `agent-console.tsx` (bản inline): lấy `focusToken` từ store và truyền `focusToken={focusToken}` cho `AgentPromptInput`.

- [ ] **Step 5: Viết lại `site-footer.tsx`**

Client component (nhận callback):

```tsx
<footer className="border-t border-border">
  <Container className="flex flex-wrap items-center justify-between gap-3 py-8 text-xs text-subtle">
    <span>© {YEAR} Phạm Hồng Thái</span>
    <Button variant="link" size="sm" className="h-auto p-0 text-xs text-subtle hover:text-foreground" onClick={onAskAgent}>
      Thích hỏi trực tiếp? Chat với agent
    </Button>
  </Container>
</footer>
```

Giữ `const YEAR = new Date().getFullYear()` ở module scope (tránh giá trị không ổn định khi prerender).

- [ ] **Step 6: Nối callback trong `app-shell.tsx`**

Thêm component nội bộ nằm trong provider:

```tsx
function PageFooter({ onShowAgent }: { onShowAgent: () => void }) {
  const { focusPrompt } = useAgentConsole();
  return (
    <SiteFooter
      onAskAgent={() => {
        onShowAgent();
        focusPrompt();
      }}
    />
  );
}
```

Trong `AppShell` render `<PageFooter onShowAgent={() => setMode('agent')} />` thay `<SiteFooter />`.

- [ ] **Step 7: Chạy lại test**

Run: `pnpm --filter web test -- tests/site-footer.test.tsx tests/app-shell.test.tsx`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/web
git commit -m "feat(web): slim footer with ask-agent action"
```

---

### Task 8: Bỏ bề mặt console dạng sheet, shortcut và `open` state

**Files:**
- Modify: `apps/web/src/components/agent-console.tsx`
- Modify: `apps/web/src/components/agent/use-agent-console.tsx`
- Modify: `apps/web/src/agent/README.md`
- Test: `apps/web/tests/agent-console.test.tsx`, `apps/web/tests/agent-console-state.test.tsx`
- Delete: `apps/web/tests/console-shortcut.test.tsx`

**Interfaces:**
- Produces: `AgentConsole()` không props (luôn inline); `AgentConsoleProvider` bỏ prop `defaultOpen`; `AgentConsoleStore` bỏ `open`, `setOpen`.
- Consumes: `Card`, `CardContent`, `Separator`, `ChatView`, `AgentWelcome`, `AgentPromptInput`, `useAgentConsole`.

- [ ] **Step 1: Viết lại test (fail trước)**

- Xóa `apps/web/tests/console-shortcut.test.tsx`; trong `apps/web/src/components/app-shell.tsx` đổi `<AgentConsole variant="inline" />` thành `<AgentConsole />`.
- `apps/web/tests/agent-console-state.test.tsx`: thay hai test cũ bằng:

```tsx
it('thread giữ nguyên khi console unmount rồi mount lại (đổi mode)', async () => {
  const chat = fakeChat();
  const { rerender } = render(
    <AgentConsoleProvider chat={chat}>
      <AgentConsole />
    </AgentConsoleProvider>,
  );
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: '/help' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();

  rerender(<AgentConsoleProvider chat={chat}><span>Trang</span></AgentConsoleProvider>);
  rerender(<AgentConsoleProvider chat={chat}><AgentConsole /></AgentConsoleProvider>);
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();
});
```

- `apps/web/tests/agent-console.test.tsx`: bỏ `defaultOpen` khỏi helper và mọi call site (`grep "defaultOpen: true"`), bỏ `variant="inline"` (console giờ luôn render inline nên test vẫn thấy `Lệnh` ngay).
- `apps/web/tests/agent-sessions.test.tsx`: bỏ `variant="inline"` (đã làm ở Task 6 nếu còn sót).

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-console-state.test.tsx tests/agent-console.test.tsx`
Expected: FAIL vì `AgentConsole` còn nhận `variant`, provider còn `defaultOpen` (TS/test runtime).

- [ ] **Step 3: Rút gọn `agent-console.tsx`**

- Bỏ prop `variant`, nhánh `Sheet`, `Sheet*` imports, `Button` nổi, `useEffect` listener `Ctrl/Cmd+Shift+A`, `open`/`setOpen`.
- Chỉ còn:

```tsx
export function AgentConsole() {
  const { thread, value, setValue, submit, busy, error, stop, focusToken } = useAgentConsole();
  // Card size="sm" > CardContent > panel (AgentWelcome|ChatView) + Separator + AgentPromptInput(focusToken)
}
```

- Giữ export type ở đầu file (`export type { AgentLike, ChatLike, ... } from '@/components/agent/types';`).

- [ ] **Step 4: Rút gọn provider**

Trong `use-agent-console.tsx`: bỏ `defaultOpen` prop, `const [open, setOpen]`, hai field `open`/`setOpen` khỏi type và store, và cập nhật JSDoc đang nhắc `defaultOpen`.

- [ ] **Step 5: Cập nhật `apps/web/src/agent/README.md`**

Bỏ bullet "Nút nổi Agent … Ctrl/Cmd+Shift+A mở sheet"; thay bằng: agent là một mode của shell, chuyển bằng ModeSwitch; console chỉ có một bề mặt inline.

- [ ] **Step 6: Chạy toàn bộ test web**

Run: `pnpm --filter web test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add apps/web
git commit -m "refactor(web): single inline agent surface"
```

---

### Task 9: Cập nhật tài liệu bàn giao + kiểm chứng toàn bộ

**Files:**
- Modify: `HANDOFF.md` (§9)
- Modify (nếu cần): `apps/web/src/agent/README.md`

**Interfaces:**
- Consumes: kết quả Task 1–8.

- [ ] **Step 1: Cập nhật `HANDOFF.md` §9**

Thay các mô tả cũ (header cả hai chế độ, sheet + nút nổi + shortcut, `MobileDrawer`) bằng:
- desktop không có header; nav/social/theme nằm ở sidebar (shadcn `Sidebar` trong `packages/ui`);
- header chỉ mobile `md:hidden`;
- footer mảnh chỉ ở chế độ Trang;
- một agent surface inline, không còn sheet/`Ctrl+Shift+A`;
- spec nguồn chân lý mới: `docs/superpowers/specs/2026-12-14-shell-ui-refinement-design.md`.

- [ ] **Step 2: Chạy full CI**

Run: `pnpm turbo run lint typecheck test build`
Expected: tất cả task xanh.

- [ ] **Step 3: Kiểm chứng tay**

Run: `pnpm --filter web dev` rồi kiểm tra:
- desktop không có header; sidebar có identity, mode switch, nav, GitHub/Notion, theme 3 lựa chọn; `Ctrl/Cmd+B` thu gọn/mở;
- mobile (thu hẹp cửa sổ) có header, mở menu bằng trigger, đóng bằng Escape;
- `/` mở Agent, `/blog` mở Trang; chuyển mode không reset hội thoại;
- ở chế độ Trang: footer mảnh một dòng; bấm "Chat với agent" → sang Agent và con trỏ ở ô nhập;
- `Ctrl/Cmd+Shift+A` không mở gì nữa.

- [ ] **Step 4: Commit**

```bash
git add HANDOFF.md apps/web/src/agent/README.md
git commit -m "docs: update handoff for refined shell"
```
