# Sidebar Inset + Rail + Empty Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Khớp sidebar/empty chat với repo mẫu: inset thật (frame background, nội dung chính nổi), kích thước 272/64/300, rail 64px theo mẫu thay `SidebarRail`, và ô nhập nằm trong cụm giữa khi thread rỗng.

**Architecture:** `Sidebar` chuyển sang `variant="inset"`; khi `state === 'collapsed'` render rail riêng thay vì panel shadcn. `AgentConsole` bỏ Card lồng và tách hai nhánh: empty (welcome + input căn giữa) và có thread (ChatView + input ghim đáy).

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind v4, shadcn/Base UI (`packages/ui`), motion, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-sidebar-inset-rail-design.md`

## Global Constraints

- Import `packages/ui` qua subpath; monochrome tokens; không email/phone trên site.
- Một `AgentConsoleProvider`; thread không reset khi đổi mode.
- Không thêm dependency; không đổi logic agent/model/tool.
- `packages/ui` không import `@ui-sdk/*`.
- CI: `pnpm turbo run lint typecheck test build`.

## Review Focus

1. **Rail thu gọn mất control** (ModeSwitch/Theme) → test rail đòi đủ Agent/Trang và nút theme. (Task 2)
2. **Inset nhưng sidebar vẫn trắng** → token test đòi `--sidebar: var(--background)` + app-shell đòi `bg-surface` trên inset. (Task 1, 2)
3. **Kích thước sai** → packages/ui test đòi `--sidebar-width: 17rem`, `--sidebar-width-icon: 4rem`. (Task 1)
4. **Empty chat hiện hai ô nhập** (welcome + đáy) → test đòi đúng một form. (Task 3)
5. **Nav collapsed thành nút rỗng** → rail dùng icon có accessible name. (Task 2)

---

### Task 1: Kích thước sidebar + token `--sidebar`

**Files:**
- Modify: `packages/ui/src/components/sidebar.tsx:30-32`
- Modify: `packages/ui/src/styles/globals.css` (`:root` và `.dark`)
- Test: `packages/ui/tests/sidebar.test.tsx`, `apps/web/tests/tokens.test.ts`

**Interfaces:**
- Produces: `SIDEBAR_WIDTH = "17rem"`, `SIDEBAR_WIDTH_ICON = "4rem"`, `SIDEBAR_WIDTH_MOBILE = "18.75rem"`; token `--sidebar: var(--background)` ở cả hai theme.

- [ ] **Step 1: Viết test fail trước**

Thêm vào `packages/ui/tests/sidebar.test.tsx`:

```tsx
it('dùng kích thước 272/64 theo thiết kế', () => {
  render(
    <SidebarProvider>
      <Sidebar>
        <div />
      </Sidebar>
    </SidebarProvider>,
  );
  const wrapper = document.querySelector('[data-slot="sidebar-wrapper"]') as HTMLElement;
  expect(wrapper.style.getPropertyValue('--sidebar-width')).toBe('17rem');
  expect(wrapper.style.getPropertyValue('--sidebar-width-icon')).toBe('4rem');
});
```

Thêm vào `apps/web/tests/tokens.test.ts` trong test "dùng palette monochrome tạm thời":

```ts
expect(css).toContain('--sidebar: var(--background);');
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter @thaipham-coder/ui test -- tests/sidebar.test.tsx`
Run: `pnpm --filter web test -- tests/tokens.test.ts`
Expected: FAIL (16rem/3rem; `--sidebar: var(--surface)`).

- [ ] **Step 3: Sửa constant và token**

`packages/ui/src/components/sidebar.tsx`:

```ts
const SIDEBAR_WIDTH = "17rem"
const SIDEBAR_WIDTH_MOBILE = "18.75rem"
const SIDEBAR_WIDTH_ICON = "4rem"
```

`packages/ui/src/styles/globals.css`: trong cả `:root` và `.dark`, đổi `--sidebar: var(--surface);` thành `--sidebar: var(--background);`.

- [ ] **Step 4: Chạy lại test**

Run: `pnpm --filter @thaipham-coder/ui test`
Run: `pnpm --filter web test -- tests/tokens.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/ui apps/web/tests/tokens.test.ts
git commit -m "feat(ui): match sidebar sizes and inset frame to the design"
```

---

### Task 2: Inset + rail riêng + nav icons

**Files:**
- Modify: `apps/web/src/components/sidebar.tsx`
- Modify: `apps/web/src/components/app-shell.tsx:50`
- Test: `apps/web/tests/sidebar-rail.test.tsx` (mới), `apps/web/tests/app-shell.test.tsx`

**Interfaces:**
- Consumes: `useSidebar()` (`state`, `toggleSidebar`), `ThemeToggle`, `Mark`, `LayoutGroup`/`motion` (Task 1 constants đã có).
- Produces: `Sidebar({ mode, onModeChange })` vẫn giữ API; rail nội bộ `SidebarRailContent`.

- [ ] **Step 1: Viết test fail trước**

Tạo `apps/web/tests/sidebar-rail.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import { Sidebar } from '@/components/sidebar';

vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false, media: query, onchange: null,
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('rail thu gọn vẫn có mode, theme, avatar và New chat', () => {
  render(
    <AgentConsoleProvider>
      <SidebarProvider>
        <Sidebar mode="agent" onModeChange={vi.fn()} />
      </SidebarProvider>
    </AgentConsoleProvider>,
  );
  fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  const rail = document.querySelector('[data-testid="sidebar-rail"]') as HTMLElement;
  expect(rail).toBeTruthy();
  expect(within(rail).getByRole('button', { name: 'Agent' })).toBeTruthy();
  expect(within(rail).getByRole('button', { name: 'Trang' })).toBeTruthy();
  expect(within(rail).getByRole('button', { name: 'Đổi giao diện' })).toBeTruthy();
  expect(within(rail).getByText('PT')).toBeTruthy();
  expect(within(rail).getByRole('button', { name: 'New chat' })).toBeTruthy();
});

it('inset content là card surface, sidebar frame không trắng', () => {
  render(
    <AgentConsoleProvider>
      <SidebarProvider>
        <Sidebar mode="page" onModeChange={vi.fn()} />
      </SidebarProvider>
    </AgentConsoleProvider>,
  );
  const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  expect(sidebar.getAttribute('data-variant')).toBe('inset');
});
```

Trong `apps/web/tests/app-shell.test.tsx`, cập nhật test "sidebar thu gọn vẫn giữ accessible name cho nav/social": sau `Ctrl+B`, assert rail có `Agent`, `Trang`, `Sáng` và `PT`; GitHub/Notion chỉ còn khi mở rộng (bấm `Ctrl+B` lại rồi assert). Đồng thời thêm assert `screen.getByLabelText`? Không needed.

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/sidebar-rail.test.tsx tests/app-shell.test.tsx`
Expected: FAIL (không có `data-testid="sidebar-rail"`, variant không phải inset).

- [ ] **Step 3: Viết lại `sidebar.tsx`**

- `const { state, toggleSidebar } = useSidebar();` trong `Sidebar`.
- Root: `<SidebarRoot variant="inset" collapsible="icon">`; bỏ `<SidebarRail />`.
- Nếu `state === 'collapsed'` render `<SidebarRailContent mode={mode} onModeChange={onModeChange} />`, ngược lại render panel hiện tại (header/mode/content/footer).
- `SidebarRailContent` (export để test):

```tsx
export function SidebarRailContent({ mode, onModeChange }: { mode: ShellMode; onModeChange: (mode: ShellMode) => void }) {
  const { toggleSidebar } = useSidebar();
  const { newChat } = useAgentConsole();
  return (
    <div data-testid="sidebar-rail" className="flex h-full w-16 flex-col items-center gap-1 py-3">
      {/* Button ghost icon: Mở rộng sidebar (toggleSidebar), divider */}
      {/* LayoutGroup id="rail-mode" + 2 Button ghost icon có aria-label:
          Agent (Mark size-4) / Trang (LayoutGrid size-4), motion pill layoutId="rail-pill" ở nút active */}
      {/* mode === 'agent' && Button New chat (Plus, onClick newChat) */}
      <div className="flex-1" />
      {/* Button Blog render={<Link href="/blog" />} aria-label="Blog" (NotebookPen) */}
      <ThemeToggle />
      <Avatar className="mt-1"><AvatarFallback>PT</AvatarFallback></Avatar>
    </div>
  );
}
```

- Nav icon map (không đổi `navigation.ts`):

```tsx
const NAV_ICONS: Record<string, LucideIcon> = {
  '/': House, '/experience': Briefcase, '/blog': NotebookPen,
  '/book': CalendarDays, '/how-it-works': CircleHelp,
};
```

- Trong footer menu: render `<Icon aria-hidden />` trước `<span>{item.label}</span>`.
- Active: `item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)`.

- [ ] **Step 4: Inset card trong `app-shell.tsx`**

`<SidebarInset className="relative min-w-0 overflow-y-auto bg-surface md:border md:border-border">`.

- [ ] **Step 5: Chạy lại test**

Run: `pnpm --filter web test -- tests/sidebar-rail.test.tsx tests/app-shell.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web
git commit -m "feat(web): inset sidebar with a sample-style rail"
```

---

### Task 3: Empty chat theo mẫu

**Files:**
- Modify: `apps/web/src/components/agent/agent-welcome.tsx`
- Modify: `apps/web/src/components/agent-console.tsx`
- Test: `apps/web/tests/agent-welcome.test.tsx`, `apps/web/tests/agent-console.test.tsx`

**Interfaces:**
- Produces: `AgentWelcome({ onSubmit, children }: { onSubmit: (text: string) => void; children?: ReactNode })`.
- `AgentConsole` không còn `Card` ngoài; empty state chứa đúng một `AgentPromptInput`.

- [ ] **Step 1: Viết test fail trước**

Trong `apps/web/tests/agent-welcome.test.tsx` thêm:

```tsx
it('render children (ô nhập) trong cụm giữa và hint bàn phím', () => {
  render(<AgentWelcome onSubmit={vi.fn()}><div>ô nhập</div></AgentWelcome>);
  expect(screen.getByText('ô nhập')).toBeTruthy();
  expect(screen.getByText(/⌘B/)).toBeTruthy();
});
```

Trong `apps/web/tests/agent-console.test.tsx` thêm:

```tsx
it('empty state chỉ có một ô nhập', () => {
  renderConsole(<AgentConsole />, { chat: fakeChat() });
  expect(screen.getAllByRole('form', { name: 'Console lệnh' })).toHaveLength(1);
});
```

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-welcome.test.tsx tests/agent-console.test.tsx`
Expected: FAIL (AgentWelcome chưa nhận children/hint).

- [ ] **Step 3: Sửa `agent-welcome.tsx`**

- Thêm `children?: ReactNode`.
- `h2` → `h1 text-3xl font-semibold tracking-tight`; mô tả `text-[15px] leading-6`.
- Starter buttons: `rounded-xl border border-border bg-surface/50 px-3.5 py-3 text-left text-sm text-muted-foreground backdrop-blur-sm transition-colors hover:border-border-strong hover:bg-surface hover:text-foreground` (giữ `Button` hoặc nút thường + icon, arrow trang trí `aria-hidden`).
- Sau starter grid: `{children}` bọc `<div className="w-full max-w-2xl">{children}</div>`.
- Cuối: hint `<p className="text-xs text-subtle">Press <kbd ...>/</kbd> to type · <kbd ...>⌘B</kbd> to toggle the sidebar</p>` (kbd: `rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]`).

- [ ] **Step 4: Sửa `agent-console.tsx`**

Bỏ `Card`/`CardContent`; giữ một wrapper để vẫn có chiều cao:

```tsx
return (
  <div className="flex h-full min-h-0 flex-col gap-2">
    {thread.length === 0 ? (
      <AgentWelcome onSubmit={(text) => { void submit(text); }}>
        <AgentPromptInput ... focusToken={focusToken} />
      </AgentWelcome>
    ) : (
      <>
        <div className="min-h-0 flex-1">
          <ChatView ... />
        </div>
        <Separator />
        <AgentPromptInput ... focusToken={focusToken} />
      </>
    )}
  </div>
);
```

Không render ô nhập hai lần; `AgentWelcome` chỉ mount ở empty state. Canh lại class khi chạy thật nếu ChatView/AgentWelcome không giãn đúng.

- [ ] **Step 5: Chạy lại test + suite web**

Run: `pnpm --filter web test -- tests/agent-welcome.test.tsx tests/agent-console.test.tsx`
Run: `pnpm --filter web test`
Run: `pnpm --filter web lint` và `pnpm --filter web typecheck`
Expected: PASS / sạch.

- [ ] **Step 6: Commit**

```bash
git add apps/web
git commit -m "feat(web): center the empty agent chat like the reference"
```
