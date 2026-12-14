# Agent-first Dual-mode Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng app-shell hai chế độ (Agent / Trang) cho portfolio, agent-first, có header/footer trở lại, sidebar session, card tool, và palette monochrome tạm thời.

**Architecture:** `AppShell` client wrapper quanh `{children}` trong root layout giữ `mode: 'agent' | 'page'` (mặc định theo pathname), sidebar trái, header luôn hiện, footer chỉ ở chế độ Trang. Mọi state hội thoại nằm trong một `AgentConsoleProvider` duy nhất; `AgentConsole` chỉ render `inline` (agent mode) hoặc `sheet` (page mode). Trang thật vẫn mount khi ẩn để giữ SEO/ISR và để tool `snapshot/query/act` điều khiển được component.

**Tech Stack:** Next.js 16.5.1 (App Router), React 19.3, TypeScript 5, Tailwind v4, Base UI + shadcn (`packages/ui`), AI SDK 7 + `@ai-sdk/react`, OpenRouter provider, `motion` 15, `lucide-react`, Vitest 5 + Testing Library, pnpm 9 + Turborepo.

**Spec:** `docs/superpowers/specs/2026-12-14-dual-mode-agent-shell-design.md`

## Global Constraints

- Chạy mọi lệnh từ `C:\Users\hongthai\portfolio\portfolio` (gốc monorepo pnpm).
- Làm trên nhánh mới `feature/agent-first-shell`; không commit thẳng `main`.
- Không đổi `.github/workflows/*`, credentials, DNS, Vercel, luồng publish; không commit `.env`.
- Repo Git SHA-256: clone bằng `git clone`, workflow dùng `actions/checkout@v6`.
- Node 26, pnpm 9 (`pnpm@9.15.9`), CI chạy `pnpm install --frozen-lockfile` → mọi thay đổi `package.json` phải kèm `pnpm-lock.yaml` đã cập nhật.
- `@ui-sdk/core` và `@ui-sdk/react` pinned `0.1.0-beta.25`, cùng version; đọc `.d.ts` trước khi dùng option mới.
- `apps/web/AGENTS.md` do `next dev` sinh lại; nếu chạm API Next, đọc guide trong `node_modules/next/dist/docs/`.
- Nhãn chế độ là **Agent / Trang**; không email/phone trên website (HANDOFF mục 6).
- Mọi bề mặt tương tác dùng component của `packages/ui`; không hardcode class màu (`text-slate-*`, `bg-white`, …) vì `tokens.test.ts` sẽ fail.
- Lệnh kiểm tra chuẩn: `pnpm turbo run lint typecheck test build`.

## Review Focus

1. **Đổi chế độ / session khi đang stream** → reply phải dừng trước khi đổi, không rơi sang thread khác. Test ở Task 4 (`agent-sessions.test.tsx`).
2. **`children` ẩn ở agent mode nhưng vẫn focus/scroll được** → phải `hidden` + `inert`. Test ở Task 2 (`app-shell.test.tsx`).
3. **`html.dark` không khớp `&:is(.dark *)`** → đổi sang `&:where(.dark, .dark *)`. Test ở Task 1 (`tokens.test.ts`).
4. **Mobile: drawer + nút nổi Agent + `pb-24` chồng nhau** → drawer đóng được, nút không che footer. Test ở Task 2.
5. **Nút `Ctrl/Cmd+Shift+A` và `Ctrl/Cmd+B` bị browser chiếm hoặc không hoạt động khi focus trong input** → giữ fallback nút bấm. Test ở Task 2 và Task 3.

---

### Task 1: Monochrome theme tokens

**Files:**
- Modify: `packages/ui/src/styles/globals.css`
- Modify: `apps/web/src/app/globals.css`
- Test: `apps/web/tests/tokens.test.ts`

**Interfaces:**
- Consumes: none.
- Produces: token CSS `--surface`, `--subtle`, `--border-strong`, `--dot`; utility `.dot-grid`, `.scroll-thin`, `.word-in`; variant `dark` khớp cả `html.dark`.

- [ ] **Step 1: Thêm assertion token vào test hiện có**

Trong `apps/web/tests/tokens.test.ts`, thêm `readFileSync` cho `join(__dirname, '..', '..', '..', 'packages', 'ui', 'src', 'styles', 'globals.css')` và:

```ts
it('dùng palette monochrome tạm thời', () => {
  const css = readFileSync(join(__dirname, '..', '..', '..', 'packages', 'ui', 'src', 'styles', 'globals.css'), 'utf8');
  expect(css).toContain('--background: #fafafa');
  expect(css).toContain('--foreground: #0a0a0a');
  expect(css).toContain('--surface: #ffffff');
  expect(css).toContain('--background: #09090b');
  expect(css).toContain('--surface: #111113');
  expect(css).toContain('@custom-variant dark (&:where(.dark, .dark *));');
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `pnpm --filter web test -- tests/tokens.test.ts`
Expected: FAIL vì token cũ (`#ffffff`, `#0f172a`, `&:is(.dark *)`).

- [ ] **Step 3: Thay token và thêm utility**

Trong `packages/ui/src/styles/globals.css`, thay block `:root`/`.dark` bằng palette monochrome (giữ tên token shadcn, map thêm token phụ):

```css
:root {
  --background: #fafafa; --foreground: #0a0a0a; --surface: #ffffff;
  --muted: #f4f4f5; --muted-foreground: #71717a; --subtle: #a1a1aa;
  --border: #e4e4e7; --border-strong: #d4d4d8;
  --primary: var(--foreground); --primary-foreground: var(--background);
  --secondary: var(--muted); --secondary-foreground: var(--foreground);
  --accent: #18181b; --accent-foreground: #fafafa;
  --card: var(--surface); --card-foreground: var(--foreground);
  --popover: var(--surface); --popover-foreground: var(--foreground);
  --destructive: #dc2626; --destructive-foreground: #ffffff;
  --input: var(--border); --ring: var(--accent); --dot: rgba(0, 0, 0, 0.07);
  color-scheme: light;
}
.dark {
  --background: #09090b; --foreground: #fafafa; --surface: #111113;
  --muted: #18181b; --muted-foreground: #a1a1aa; --subtle: #71717a;
  --border: #232326; --border-strong: #2e2e33;
  --primary: var(--foreground); --primary-foreground: var(--background);
  --secondary: var(--muted); --secondary-foreground: var(--foreground);
  --accent: #fafafa; --accent-foreground: #09090b;
  --card: var(--surface); --card-foreground: var(--foreground);
  --popover: var(--surface); --popover-foreground: var(--foreground);
  --destructive: #f87171; --destructive-foreground: #450a0a;
  --input: var(--border); --ring: var(--accent); --dot: rgba(255, 255, 255, 0.06);
  color-scheme: dark;
}
@custom-variant dark (&:where(.dark, .dark *));
```

Giữ `--radius` và `--radius-md`. Thêm vào `@theme inline`: `--color-surface: var(--surface); --color-subtle: var(--subtle); --color-border-strong: var(--border-strong);`. Thêm utility:

```css
.dot-grid { background-image: radial-gradient(var(--dot) 1px, transparent 1px); background-size: 22px 22px; mask-image: radial-gradient(ellipse 60% 50% at 50% 40%, black 20%, transparent 75%); }
.scroll-thin { scrollbar-width: thin; scrollbar-color: var(--border-strong) transparent; }
.word-in { animation: word-in 0.55s cubic-bezier(0.2, 0.65, 0.3, 0.9) both; }
@keyframes word-in { from { opacity: 0; filter: blur(4px); } to { opacity: 1; filter: blur(0); } }
@media (prefers-reduced-motion: reduce) { .word-in { animation: none; } }
```

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `pnpm --filter web test -- tests/tokens.test.ts`
Expected: PASS cả 2 test.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/src/styles/globals.css apps/web/tests/tokens.test.ts
git commit -m "feat(ui): temporary monochrome theme tokens"
```

---

### Task 2: AppShell, header/footer, mode switch, sidebar

**Files:**
- Create: `apps/web/src/components/app-shell.tsx`
- Create: `apps/web/src/components/site-header.tsx`
- Create: `apps/web/src/components/site-footer.tsx`
- Create: `apps/web/src/components/mode-switch.tsx`
- Create: `apps/web/src/components/sidebar.tsx`
- Create: `apps/web/src/components/theme-toggle.tsx`
- Create: `apps/web/src/lib/sections.ts`
- Modify: `apps/web/src/app/layout.tsx`
- Modify: `apps/web/src/app/page.tsx`
- Modify: `apps/web/package.json` (thêm `lucide-react`)
- Modify: `pnpm-lock.yaml` (qua `pnpm install`)
- Test: `apps/web/tests/app-shell.test.tsx` (mới), `apps/web/tests/layout.test.ts` (sửa)

**Interfaces:**
- Consumes: Task 1 tokens.
- Produces:
  - `type ShellMode = 'agent' | 'page'`
  - `AppShell({ children }: { children: ReactNode })`
  - `ModeSwitch({ mode, onChange }: { mode: ShellMode; onChange: (m: ShellMode) => void })`
  - `SiteHeader({ mode, onModeChange }: { mode: ShellMode; onModeChange: (m: ShellMode) => void })`
  - `SiteFooter()` — không props.
  - `Sidebar({ mode, onModeChange, collapsed, onCollapse, onClose }: {...})`; móobile drawer do AppShell quản lý.
  - `SECTIONS: Record<string, readonly { id: string; label: string }[]>` từ `@/lib/sections`.

- [ ] **Step 1: Cài icon và viết test shell thất bại**

Chạy `pnpm --filter web add lucide-react@^1.91.0` (cập nhật `package.json` + lockfile).

Tạo `apps/web/tests/app-shell.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/app-shell';

const pathname = vi.hoisted(() => ({ value: '/' }));
vi.mock('next/navigation', () => ({
  usePathname: () => pathname.value,
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock('@ai-sdk/react', () => ({
  useChat: () => ({ messages: [], sendMessage: vi.fn(), addToolOutput: vi.fn(), setMessages: vi.fn(), status: 'ready', stop: vi.fn() }),
}));

beforeEach(() => {
  pathname.value = '/';
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

function renderShell() {
  return render(
    <AppShell>
      <section id="about">Nội dung về tôi</section>
      <section id="projects">Nội dung dự án</section>
    </AppShell>,
  );
}

describe('AppShell', () => {
  it('mở ở chế độ Agent trên / và ẩn nội dung trang nhưng vẫn mount', () => {
    renderShell();
    const content = screen.getByText('Nội dung về tôi').closest('[data-page-content]') as HTMLElement;
    expect(content.hidden).toBe(true);
    expect(content.hasAttribute('inert')).toBe(true);
    expect(screen.getByLabelText('Lệnh')).toBeTruthy();
  });

  it('chuyển sang Trang: hiện nội dung + footer, giữ chỗ cho nút nổi', () => {
    renderShell();
    fireEvent.click(screen.getByRole('tab', { name: 'Trang' }));
    const content = screen.getByText('Nội dung về tôi').closest('[data-page-content]') as HTMLElement;
    expect(content.hidden).toBe(false);
    expect(screen.getByRole('contentinfo')).toBeTruthy();
    expect(content.querySelector('.pb-24')).toBeTruthy();
  });

  it('bật Agent trên route khác không đổi nội dung route', () => {
    pathname.value = '/blog';
    renderShell();
    fireEvent.click(screen.getByRole('tab', { name: 'Agent' }));
    expect(screen.getByLabelText('Lệnh')).toBeTruthy();
    expect(screen.getByText('Nội dung về tôi')).toBeTruthy(); // vẫn mount, chỉ ẩn
  });

  it('mặc định Trang trên route khác và đổi mode khi pathname đổi', () => {
    pathname.value = '/blog';
    const { rerender } = renderShell();
    expect(screen.getByRole('tab', { name: 'Trang' }).getAttribute('aria-selected')).toBe('true');
    pathname.value = '/';
    rerender(<AppShell><section id="about">Nội dung về tôi</section></AppShell>);
    expect(screen.getByRole('tab', { name: 'Agent' }).getAttribute('aria-selected')).toBe('true');
  });

  it('Ctrl+B thu gọn sidebar', () => {
    renderShell();
    const aside = screen.getByTestId('sidebar');
    expect(aside.getAttribute('data-collapsed')).toBe('false');
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(aside.getAttribute('data-collapsed')).toBe('true');
  });

  it('drawer mobile đóng bằng Escape', () => {
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'Mở menu' }));
    expect(screen.getByTestId('mobile-drawer')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('mobile-drawer')).toBeNull();
  });

  it('“On this page” chỉ có ở / và cuộn tới section', () => {
    renderShell();
    fireEvent.click(screen.getByRole('tab', { name: 'Trang' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dự án' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
```

Sửa `apps/web/tests/layout.test.ts`: bỏ assertion "no header chrome"; thay bằng:

```ts
it('mounts the shell and bridges', () => {
  expect(source).toContain('<AppShell');
  expect(source).toContain('<SiteNavBridge');
  expect(source).toContain('<ThemeBridge');
  expect(source).toContain('<WebMcpRegistrar');
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `pnpm --filter web test -- tests/app-shell.test.tsx tests/layout.test.ts`
Expected: FAIL vì `@/components/app-shell` chưa tồn tại.

- [ ] **Step 3: Viết các component**

`apps/web/src/lib/sections.ts`:

```ts
export type SectionEntry = { id: string; label: string };
export const SECTIONS: Record<string, readonly SectionEntry[]> = {
  '/': [
    { id: 'about', label: 'Về tôi' },
    { id: 'projects', label: 'Dự án' },
  ],
};
```

`apps/web/src/components/mode-switch.tsx`: `'use client'`; hai `<button role="tab" aria-selected>` trong `div role="tablist" aria-label="Chế độ xem"`; pill `motion.span layoutId="mode-pill"` khi active; nhãn `Agent` / `Trang`; tôn trọng `useReducedMotion`.

`apps/web/src/components/theme-toggle.tsx`: `'use client'`; `useTheme()` + mounted guard như `theme-bridge.tsx`; `<Button variant="ghost" size="icon" aria-label="Đổi giao diện">` với `Sun`/`Moon`; `onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}`.

`apps/web/src/components/site-header.tsx`: `<header>` sticky top; `next/link` cho `NAV_ITEMS`; `ModeSwitch`; `ThemeToggle`. Trên mobile: nút `Mở menu` (do AppShell truyền `onOpenMenu`).

`apps/web/src/components/site-footer.tsx`: `<footer>` (`role` mặc định là contentinfo); link `NAV_ITEMS`, external links `github`/`notion` từ `@/lib/navigation`, CTA `/book`, `© {new Date().getFullYear()} Phạm Hồng Thái`.

`apps/web/src/components/sidebar.tsx`: desktop `<aside data-testid="sidebar" data-collapsed={collapsed}>` với `motion.aside` animate width 64/272; rail khi collapsed; panel gồm mode switch, "New chat" (placeholder, Task 4 nối), "On this page" từ `SECTIONS[pathname]` (chỉ render khi mảng tồn tại và `mode === 'page'`), nav links; mobile drawer render trong AppShell với `data-testid="mobile-drawer"`.

`apps/web/src/components/app-shell.tsx`: `'use client'`; state `mode`, `collapsed`, `mobileOpen`; `const pathname = usePathname()`; `useEffect(() => setMode(pathname === '/' ? 'agent' : 'page'), [pathname])`; keydown listener `Ctrl/Cmd+B` và `Escape`; layout:

```tsx
<div className="flex h-dvh flex-col overflow-hidden bg-background">
  <SiteHeader mode={mode} onModeChange={setMode} onOpenMenu={() => setMobileOpen(true)} />
  <div className="flex min-h-0 flex-1">
    <Sidebar mode={mode} onModeChange={setMode} collapsed={collapsed} onCollapse={() => setCollapsed((c) => !c)} onClose={() => setMobileOpen(false)} />
    {mobileOpen && <MobileDrawer>…</MobileDrawer>}
    <main className="relative flex min-w-0 flex-1 flex-col overflow-y-auto">
      <div data-page-content hidden={mode === 'agent'} inert={mode === 'agent' ? true : undefined} className="flex flex-1 flex-col">
        <Container className="flex-1 pb-24">{children}</Container>
        <SiteFooter />
      </div>
      {mode === 'agent' && <div className="absolute inset-0 overflow-y-auto p-4"><AgentConsole defaultOpen /></div>}
      {mode === 'page' && <AgentConsole />}
    </main>
  </div>
</div>
```

Ghi chú: tạm thời render hai nhánh `AgentConsole` khác vị trí sẽ reset state khi đổi chế độ; Task 3 gộp thành một instance. Đánh dấu mỗi nhánh bằng `// TODO(Task 3): một instance`. Test Task 2 chỉ assert input inline xuất hiện trên `/`.

`apps/web/src/app/layout.tsx`: bọc `{children}` bằng `<AppShell>` bên trong `ConfirmProvider`; bỏ `<Container>` và `pb-24` khỏi layout (đã chuyển vào shell); giữ `SiteNavBridge`, `ThemeBridge`, `WebMcpRegistrar` ở root; bỏ `<AgentConsole />` khỏi layout (nằm trong shell).

`apps/web/src/app/page.tsx`: thêm `id="about"` cho section hero, bọc `<ProjectsSection>` trong `<section id="projects">`.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `pnpm --filter web test -- tests/app-shell.test.tsx tests/layout.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web package.json pnpm-lock.yaml
git commit -m "feat(web): dual-mode app shell with header, footer and sidebar"
```

---

### Task 3: Một AgentConsole duy nhất, hai variant

**Files:**
- Create: `apps/web/src/components/agent/use-agent-console.tsx`
- Modify: `apps/web/src/components/agent-console.tsx`
- Modify: `apps/web/src/components/app-shell.tsx`
- Test: `apps/web/tests/agent-console-state.test.tsx` (mới), `apps/web/tests/console-shortcut.test.tsx`, `apps/web/tests/agent-console.test.tsx`

**Interfaces:**
- Consumes: Task 2 `AppShell`.
- Produces:
  - `type AgentConsoleStore = { thread: ThreadItem[]; value: string; setValue(v: string): void; open: boolean; setOpen(v: boolean): void; busy: boolean; error: boolean; submit(): Promise<void>; runCommand(raw: string): Promise<CommandOutcome> }`
  - `AgentConsoleProvider({ agent?: AgentLike; chat?: ChatLike; defaultOpen?: boolean; children: ReactNode })` — `open` khởi tạo `useState(defaultOpen)`, không dùng effect mirror prop.
  - `useAgentConsole(): AgentConsoleStore`
  - `AgentConsole({ variant = 'sheet' }: { variant?: 'inline' | 'sheet' })`

- [ ] **Step 1: Viết test thất bại**

`apps/web/tests/agent-console-state.test.tsx`:

```tsx
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentConsole } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import type { ChatLike } from '@/components/agent/types';

afterEach(cleanup);

function fakeChat(): ChatLike {
  return { messages: [], sendMessage: vi.fn(), addToolOutput: vi.fn(), setMessages: vi.fn(), status: 'ready', stop: vi.fn() };
}

it('đổi variant không reset thread', async () => {
  const chat = fakeChat();
  const { rerender } = render(
    <AgentConsoleProvider agent={{ snapshot: () => [], query: vi.fn(), act: vi.fn() }} chat={chat}>
      <AgentConsole variant="inline" />
    </AgentConsoleProvider>,
  );
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: '/help' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();

  rerender(
    <AgentConsoleProvider agent={{ snapshot: () => [], query: vi.fn(), act: vi.fn() }} chat={chat}>
      <AgentConsole variant="sheet" />
    </AgentConsoleProvider>,
  );
  fireEvent.keyDown(window, { key: 'A', code: 'KeyA', ctrlKey: true, shiftKey: true });
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();
});

it('inline không có nút nổi; sheet có nút nổi', () => {
  const chat = fakeChat();
  const { rerender } = render(
    <AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /></AgentConsoleProvider>,
  );
  expect(screen.queryByRole('button', { name: 'Mở Agent console' })).toBeNull();
  rerender(<AgentConsoleProvider chat={chat}><AgentConsole variant="sheet" /></AgentConsoleProvider>);
  expect(screen.getByRole('button', { name: 'Mở Agent console' })).toBeTruthy();
});
```

Cập nhật `tests/agent-console.test.tsx` và `tests/console-shortcut.test.tsx`: mọi `render(<AgentConsole ... />)` bọc qua helper:

```tsx
function renderConsole(ui: React.ReactElement, props: { agent?: AgentLike; chat?: ChatLike; defaultOpen?: boolean } = {}) {
  return render(<AgentConsoleProvider {...props}>{ui}</AgentConsoleProvider>);
}
```

và thay `render(<AgentConsole agent={agent} defaultOpen />)` bằng `renderConsole(<AgentConsole />, { agent, defaultOpen: true })`.

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-console-state.test.tsx tests/agent-console.test.tsx tests/console-shortcut.test.tsx`
Expected: FAIL vì `use-agent-console` chưa tồn tại.

- [ ] **Step 3: Tách store và variant**

Chuyển toàn bộ state/logic trong `agent-console.tsx` (thread, value, open, refs, `runCommand`, `handleToolCall`, `syncMessages`, `useChat`, sync effect, `handleSubmit`, `busy`) sang `use-agent-console.tsx`:

```tsx
export function AgentConsoleProvider({ agent, chat, children }: { agent?: AgentLike; chat?: ChatLike; children: ReactNode }) {
  // … toàn bộ logic hiện có …
  return <AgentConsoleContext.Provider value={store}>{children}</AgentConsoleContext.Provider>;
}
export function useAgentConsole(): AgentConsoleStore {
  const store = useContext(AgentConsoleContext);
  if (!store) throw new Error('useAgentConsole phải nằm trong AgentConsoleProvider');
  return store;
}
```

`AgentConsole` còn lại phần render:

```tsx
export function AgentConsole({ variant = 'sheet', defaultOpen = false }: { variant?: 'inline' | 'sheet'; defaultOpen?: boolean }) {
  const { open, setOpen, thread, value, setValue, submit, busy, error } = useAgentConsole();
  useEffect(() => { if (defaultOpen) setOpen(true); }, [defaultOpen, setOpen]);
  // shortcut Ctrl/Cmd+Shift+A giữ nguyên ở đây
  const panel = (
    <>
      <ChatView items={thread} emptyLabel="Chưa có tin nhắn." />
      <Separator />
      <AgentPromptInput value={value} onValueChange={setValue} onSubmit={() => void submit()} busy={busy} error={error} />
    </>
  );
  if (variant === 'inline') {
    return <Card size="sm" className="flex h-full min-h-0 flex-col"><CardContent className="flex min-h-0 flex-1 flex-col gap-2">{panel}</CardContent></Card>;
  }
  return (
    <>
      <Button type="button" aria-label="Mở Agent console" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-40 h-11 -translate-x-1/2 rounded-full px-5 shadow-lg">Agent</Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="gap-3">
          <SheetHeader className="pr-8"><SheetTitle>Agent console</SheetTitle><SheetDescription>Gõ /help để xem các lệnh, hoặc nhắn cho model.</SheetDescription></SheetHeader>
          <Card size="sm" className="flex min-h-0 flex-1 flex-col"><CardContent className="flex min-h-0 flex-1 flex-col gap-2">{panel}</CardContent></Card>
        </SheetContent>
      </Sheet>
    </>
  );
}
```

`app-shell.tsx`: `<AgentConsoleProvider>` bọc toàn bộ shell; trong `main` render đúng **một** `<AgentConsole variant={mode === 'agent' ? 'inline' : 'sheet'} />`; inline bọc trong container `absolute inset-0 overflow-y-auto p-4`, sheet tự lo nút nổi.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `pnpm --filter web test -- tests/agent-console-state.test.tsx tests/agent-console.test.tsx tests/console-shortcut.test.tsx tests/app-shell.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src apps/web/tests
git commit -m "refactor(web): single agent console store with inline and sheet variants"
```

---

### Task 4: Session sidebar và nút Stop

**Files:**
- Modify: `apps/web/src/components/agent/use-agent-console.tsx`
- Modify: `apps/web/src/components/agent/types.ts` (thêm `stop?(): void` vào `ChatLike`)
- Modify: `apps/web/src/components/agent/prompt-input.tsx` (nút Dừng)
- Modify: `apps/web/src/components/sidebar.tsx` (session list)
- Test: `apps/web/tests/agent-sessions.test.tsx` (mới), `apps/web/tests/agent-prompt-input.test.tsx`

**Interfaces:**
- Consumes: Task 3 `useAgentConsole`.
- Produces:
  - `type AgentSession = { id: string; title: string; messages: readonly ChatMessageLike[] }`
  - store thêm: `sessions: readonly AgentSession[]`, `activeId: string | null`, `newChat(): void`, `selectChat(id: string): void`, `deleteChat(id: string): void`, `stop(): void`
  - `AgentPromptInput` thêm prop `onStop?: () => void`; khi `busy && onStop` render `InputGroupButton` nhãn `Dừng`.

- [ ] **Step 1: Viết test thất bại**

`apps/web/tests/agent-sessions.test.tsx`:

```tsx
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentConsole } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import { SessionsList } from '@/components/sidebar';
import type { ChatLike } from '@/components/agent/types';

afterEach(cleanup);

function fakeChat(overrides: Partial<ChatLike> = {}): ChatLike {
  return { messages: [], sendMessage: vi.fn(), addToolOutput: vi.fn(), setMessages: vi.fn(), status: 'ready', stop: vi.fn(), ...overrides };
}

function send(text: string) {
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: text } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
}

it('gửi tin đầu tiên tạo session với title từ câu hỏi', async () => {
  render(
    <AgentConsoleProvider chat={fakeChat()}>
      <AgentConsole variant="inline" /><SessionsList />
    </AgentConsoleProvider>,
  );
  act(() => send('Xin chào'));
  expect(await screen.findByText('Xin chào')).toBeTruthy();
});

it('New chat dừng stream và xóa messages hiện tại', () => {
  const chat = fakeChat();
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Xin chào'));
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  expect(chat.stop).toHaveBeenCalled();
  expect(chat.setMessages).toHaveBeenCalledWith([]);
});

it('chọn session cũ dừng stream và khôi phục qua setMessages', () => {
  const chat = fakeChat();
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  vi.mocked(chat.setMessages).mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(chat.stop).toHaveBeenCalled();
  expect(chat.setMessages).toHaveBeenCalled();
});

it('nút Dừng gọi chat.stop khi đang trả lời', () => {
  const chat = fakeChat({ status: 'streaming' });
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /></AgentConsoleProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
  expect(chat.stop).toHaveBeenCalled();
});

it('chọn session khác khi đang stream thì dừng stream trước', () => {
  const chat = fakeChat({ status: 'streaming' });
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(chat.stop).toHaveBeenCalled();
});

it('/clear giữ session nhưng xóa messages của nó', () => {
  const chat = fakeChat();
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  act(() => send('/clear'));
  expect(screen.getByRole('button', { name: 'Câu một' })).toBeTruthy();
  expect(chat.setMessages).toHaveBeenLastCalledWith([]);
});
```

Thêm vào `tests/agent-prompt-input.test.tsx`: khi `busy` và có `onStop`, nút `Dừng` hiện và gọi callback.

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-sessions.test.tsx tests/agent-prompt-input.test.tsx`
Expected: FAIL vì `SessionsList`, `stop` và nút `Dừng` chưa có.

- [ ] **Step 3: Cài session state và nút Dừng**

Trong `use-agent-console.tsx`:

```ts
const [sessions, setSessions] = useState<AgentSession[]>([]);
const [activeId, setActiveId] = useState<string | null>(null);
const stop = useCallback(() => { activeChat.stop?.(); }, [activeChat]);
const ensureSession = (title: string) => { /* tạo id crypto.randomUUID(), setActiveId, prepend session */ };
const newChat = () => { stop(); setActiveId(null); activeChat.setMessages([]); };
const selectChat = (id: string) => { stop(); const s = sessions.find((x) => x.id === id); if (!s) return; setActiveId(id); activeChat.setMessages([...s.messages]); };
const deleteChat = (id: string) => { if (id === activeId) { stop(); setActiveId(null); activeChat.setMessages([]); } setSessions((ss) => ss.filter((s) => s.id !== id)); };
```

Mỗi khi `activeChat.messages` đổi, cập nhật `messages` của session active trong `useEffect`. `submit()`: nếu là tin model và chưa có session active → `ensureSession(text.slice(0, 42))` trước khi `sendMessage`. `/clear` giữ session nhưng set `messages: []`.

`prompt-input.tsx`: thêm `onStop?: () => void`; trong `InputGroupAddon`, khi `busy && onStop` render:

```tsx
<InputGroupButton type="button" aria-label="Dừng" variant="outline" size="sm" onClick={onStop}>Dừng</InputGroupButton>
```

`sidebar.tsx`: export `SessionsList()` dùng `useAgentConsole()`; render nút `New chat`, danh sách `sessions` (button title + nút xóa `aria-label={`Xóa ${title}`}`), mục "Recent" trống khi chưa có.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `pnpm --filter web test -- tests/agent-sessions.test.tsx tests/agent-prompt-input.test.tsx tests/agent-console.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src apps/web/tests
git commit -m "feat(web): agent sessions and stop control"
```

---

### Task 5: Welcome screen, starter prompts và nhịp thinking

**Files:**
- Create: `apps/web/src/components/agent/agent-welcome.tsx`
- Create: `apps/web/src/components/agent/starter-prompts.ts`
- Create: `apps/web/src/components/agent/use-thinking-pace.ts`
- Modify: `apps/web/src/components/agent/chat-view.tsx`
- Modify: `apps/web/src/components/agent-console.tsx`
- Test: `apps/web/tests/agent-welcome.test.tsx` (mới), `apps/web/tests/thinking-pace.test.tsx` (mới)

**Interfaces:**
- Consumes: Task 4 store.
- Produces:
  - `STARTER_PROMPTS: readonly { label: string; icon: 'briefcase' | 'cpu' | 'folder' | 'hammer' }[]`
  - `AgentWelcome({ onSubmit }: { onSubmit: (text: string) => void })`
  - `useThinkingPace(active: boolean, delayMs = 600): boolean` — trả `true` khi đã đủ delay hoặc `active` là false.

- [ ] **Step 1: Viết test thất bại**

`apps/web/tests/agent-welcome.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentWelcome } from '@/components/agent/agent-welcome';
import { STARTER_PROMPTS } from '@/components/agent/starter-prompts';

afterEach(cleanup);

it('hiện đủ starter prompts và gửi câu đã chọn', () => {
  const onSubmit = vi.fn();
  render(<AgentWelcome onSubmit={onSubmit} />);
  expect(screen.getAllByRole('button')).toHaveLength(STARTER_PROMPTS.length);
  fireEvent.click(screen.getByRole('button', { name: STARTER_PROMPTS[0].label }));
  expect(onSubmit).toHaveBeenCalledWith(STARTER_PROMPTS[0].label);
});
```

`apps/web/tests/thinking-pace.test.tsx`:

```tsx
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useThinkingPace } from '@/components/agent/use-thinking-pace';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('giữ 600ms trước khi cho hiện token đầu', () => {
  const { result, rerender } = renderHook(({ active }) => useThinkingPace(active), { initialProps: { active: true } });
  expect(result.current).toBe(false);
  vi.advanceTimersByTime(599);
  rerender({ active: true });
  expect(result.current).toBe(false);
  vi.advanceTimersByTime(1);
  rerender({ active: true });
  expect(result.current).toBe(true);
});

it('không chờ khi không active', () => {
  const { result } = renderHook(() => useThinkingPace(false));
  expect(result.current).toBe(true);
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-welcome.test.tsx tests/thinking-pace.test.tsx`
Expected: FAIL vì module chưa tồn tại.

- [ ] **Step 3: Viết implementation**

`starter-prompts.ts`: 4 câu tiếng Việt bám dữ liệu thật của `profile` (ví dụ `"Bạn làm công việc gì?"`, `"Dự án nổi bật nhất?"`, `"Kinh nghiệm của bạn?"`, `"Có bài blog nào mới?"`).

`agent-welcome.tsx`: khối căn giữa với `dot-grid` lớp nền, avatar/`Mark` (Task 7 dùng sau, tạm dùng badge chữ `HT`), tiêu đề `Xin chào, mình là agent của Hồng Thái.`, mô tả ngắn, `AgentPromptInput` không nằm trong welcome (vẫn ở console), 4 nút starter dạng card.

`use-thinking-pace.ts`:

```ts
export function useThinkingPace(active: boolean, delayMs = 600): boolean {
  const [ready, setReady] = useState(!active);
  useEffect(() => {
    if (!active) { setReady(true); return; }
    setReady(false);
    const timer = setTimeout(() => setReady(true), delayMs);
    return () => clearTimeout(timer);
  }, [active, delayMs]);
  return active ? ready : true;
}
```

`chat-view.tsx`: trong `ChatTurn`, với assistant text part đang `streaming` và là part text đầu tiên, bọc bằng component `PacedText` dùng `useThinkingPace(true)`; khi chưa ready render `null` (giữ chỗ bằng `TraceLine` "Đang suy nghĩ…" nếu muốn). Tối giản: thêm

```tsx
function PacedText({ children }: { children: ReactNode }) {
  const ready = useThinkingPace(true);
  if (!ready) return <span className="text-muted-foreground">Đang suy nghĩ…</span>;
  return <>{children}</>;
}
```

và dùng cho text part assistant khi `part.state === 'streaming'`.

`agent-console.tsx` inline variant: khi `thread.length === 0`, render `<AgentWelcome onSubmit={(text) => { setValue(text); void submit(); }} />` thay cho `ChatView`; vẫn hiện prompt input bên dưới.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `pnpm --filter web test -- tests/agent-welcome.test.tsx tests/thinking-pace.test.tsx tests/agent-console.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src apps/web/tests
git commit -m "feat(web): agent welcome, starter prompts and thinking pace"
```

---

### Task 6: Tool cards và follow-up chips

**Files:**
- Create: `apps/web/src/components/agent/tool-card.tsx`
- Create: `apps/web/src/components/agent/follow-ups.ts`
- Modify: `apps/web/src/components/agent/chat-view.tsx`
- Test: `apps/web/tests/tool-card.test.tsx` (mới), `apps/web/tests/follow-ups.test.ts` (mới)

**Interfaces:**
- Consumes: `ChatPartLike` từ `./types`.
- Produces:
  - `ToolCard({ part }: { part: ChatPartLike })` — render `null` khi không phải tool `output-available` hoặc tool không có card.
  - `followUpsFor(toolNames: readonly string[]): readonly string[]` — tối đa 3 gợi ý, unique.

- [ ] **Step 1: Viết test thất bại**

`apps/web/tests/tool-card.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ToolCard } from '@/components/agent/tool-card';

afterEach(cleanup);

const base = { type: 'tool-go', toolName: 'go', state: 'output-available' };

it('go hiện đích đã mở', () => {
  render(<ToolCard part={{ ...base, input: { destination: 'blog' }, output: { ok: true } }} />);
  expect(screen.getByText('blog')).toBeTruthy();
});

it('filter hiện tag', () => {
  render(<ToolCard part={{ type: 'tool-filter', toolName: 'filter', state: 'output-available', input: { tag: 'nextjs' }, output: { ok: true } }} />);
  expect(screen.getByText('nextjs')).toBeTruthy();
});

it('book_submit hiện trạng thái chờ xác nhận', () => {
  render(<ToolCard part={{ type: 'tool-book_submit', toolName: 'book_submit', state: 'approval-requested' }} />);
  expect(screen.getByText('Chờ xác nhận')).toBeTruthy();
});

it('tool lạ không render gì', () => {
  const { container } = render(<ToolCard part={{ type: 'tool-unknown', toolName: 'unknown', state: 'output-available', output: {} }} />);
  expect(container.firstChild).toBeNull();
});
```

`apps/web/tests/follow-ups.test.ts`:

```ts
import { expect, it } from 'vitest';
import { followUpsFor } from '@/components/agent/follow-ups';

it('gợi ý theo tool đã chạy, tối đa 3 và không trùng', () => {
  const out = followUpsFor(['go', 'go', 'filter', 'book']);
  expect(out.length).toBeLessThanOrEqual(3);
  expect(new Set(out).size).toBe(out.length);
  expect(out).toContain('Xem blog của bạn');
});

it('không có tool thì không gợi ý', () => {
  expect(followUpsFor([])).toEqual([]);
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `pnpm --filter web test -- tests/tool-card.test.tsx tests/follow-ups.test.ts`
Expected: FAIL vì module chưa tồn tại.

- [ ] **Step 3: Viết implementation và gắn vào thread**

`tool-card.tsx`:

```tsx
const CARD_TOOLS = new Set(['snapshot', 'query', 'go', 'open', 'theme', 'filter', 'book', 'book_submit']);
export function ToolCard({ part }: { part: ChatPartLike }) {
  if (part.state === 'approval-requested') return <Item variant="muted" size="sm"><ItemContent><ItemTitle>Chờ xác nhận</ItemTitle></ItemContent></Item>;
  if (part.state !== 'output-available' || !part.toolName || !CARD_TOOLS.has(part.toolName)) return null;
  // switch theo part.toolName: đọc part.input (destination/tag/value/action…) và trạng thái output,
  // rút gọn thành một dòng, dùng Card size="sm" + Badge. Không bịa shape output mới.
}
```

`follow-ups.ts`:

```ts
const BY_TOOL: Record<string, readonly string[]> = {
  go: ['Xem blog của bạn', 'Mở trang đặt lịch'],
  filter: ['Bỏ lọc dự án', 'Xem dự án khác'],
  theme: ['Đổi lại giao diện sáng'],
  book: ['Chọn giờ khác', 'Xem lịch trống hôm nay'],
  book_submit: ['Kiểm tra lịch đã đặt'],
  snapshot: ['Có gì trên trang này?'],
  query: ['Tìm thêm component'],
  open: ['Mở GitHub của bạn'],
};
export function followUpsFor(toolNames: readonly string[]): readonly string[] {
  return [...new Set(toolNames.flatMap((n) => BY_TOOL[n] ?? []))].slice(0, 3);
}
```

`chat-view.tsx`: thêm prop `onFollowUp?: (text: string) => void`; trong `AssistantTurn`, sau các part, nếu là assistant message cuối và `onFollowUp`, lấy danh sách tool name từ parts (`part.type.startsWith('tool-') ? part.type.slice(5) : null`), render `followUpsFor(...)` thành các `Button variant="outline" size="sm"`; click gọi `onFollowUp(text)`. Đồng thời render `<ToolCard part={part} />` cho mỗi tool part ngay sau `ToolLine`.

`agent-console.tsx`: truyền `onFollowUp={(text) => { setValue(text); void submit(); }}` cho `ChatView`.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `pnpm --filter web test -- tests/tool-card.test.tsx tests/follow-ups.test.ts tests/agent-console.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src apps/web/tests
git commit -m "feat(web): tool result cards and follow-up chips"
```

---

### Task 7: Mark mascot rút gọn

**Files:**
- Create: `apps/web/src/components/agent/mark.tsx`
- Modify: `apps/web/src/components/agent/agent-welcome.tsx`
- Test: `apps/web/tests/mark.test.tsx` (mới)

**Interfaces:**
- Consumes: none.
- Produces: `type MarkState = 'idle' | 'thinking' | 'writing' | 'stopped'`; `Mark({ state = 'idle', className }: { state?: MarkState; className?: string })`.

- [ ] **Step 1: Viết test thất bại**

```tsx
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Mark } from '@/components/agent/mark';

afterEach(cleanup);

it.each(['idle', 'thinking', 'writing', 'stopped'] as const)('render state %s với nhãn a11y', (state) => {
  const { getByRole } = render(<Mark state={state} />);
  const mark = getByRole('img', { name: `Agent ${state}` });
  expect(mark.getAttribute('data-state')).toBe(state);
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `pnpm --filter web test -- tests/mark.test.tsx`
Expected: FAIL vì module chưa tồn tại.

- [ ] **Step 3: Viết SVG mascot**

`mark.tsx`: SVG ba thuỳ đơn giản + hai mắt + miệng; `role="img"`, `aria-label={`Agent ${state}`}`, `data-state={state}`; class theo state: `thinking` xoay chậm (`animate-spin [animation-duration:3s]`), `writing` mắt nhìn xuống, `stopped` mắt nhắm, `idle` blink bằng CSS `@keyframes` thêm trong `globals.css` (tôn trọng reduced motion). Dùng `cn` từ `@thaipham-coder/ui/lib/utils`.

`agent-welcome.tsx`: thay badge `HT` bằng `<Mark state="idle" className="size-16" />`.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `pnpm --filter web test -- tests/mark.test.tsx tests/agent-welcome.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src apps/web/tests
git commit -m "feat(web): compact agent mark mascot"
```

---

### Task 8: Tài liệu và xác minh toàn bộ

**Files:**
- Modify: `HANDOFF.md`
- Modify: `portfolio/README.md`

**Interfaces:**
- Consumes: toàn bộ Task 1–7.
- Produces: tài liệu bàn giao cập nhật.

- [ ] **Step 1: Cập nhật HANDOFF.md mục 9**

Ghi rõ (bằng tiếng Việt, cùng giọng văn hiện có): agent-first thay agent-only; header/footer đã mở lại; bề mặt chuột được phép; theme monochrome là **tạm thời**; shell hai chế độ Agent/Trang; một `AgentConsoleProvider`; session lưu memory; các quyết định cũ ở mục 6 được override bởi spec `docs/superpowers/specs/2026-12-14-dual-mode-agent-shell-design.md`.

- [ ] **Step 2: Cập nhật README monorepo**

Thêm vào phần cấu trúc: `app-shell.tsx`, `sidebar.tsx`, `site-header.tsx`, `site-footer.tsx`, `agent/use-agent-console.tsx`; ghi chú palette monochrome tạm thời và link tới spec/plan.

- [ ] **Step 3: Chạy toàn bộ kiểm tra**

Run: `pnpm turbo run lint typecheck test build`
Expected: PASS toàn bộ (lint, typecheck, test, build).

- [ ] **Step 4: Kiểm chứng tay**

Run: `pnpm --filter web dev` rồi mở `http://localhost:3000`:
- `/` mở ở Agent, gõ `/help`, gửi một câu cho model nếu có key.
- Chuyển sang Trang: header/footer hiện, nội dung đọc được; `Ctrl/Cmd+B` thu gọn sidebar; mobile drawer mở/đóng.
- `/blog`: mở ở Trang; `Ctrl/Cmd+Shift+A` mở sheet.
- Toggle dark/light: `html.dark` áp đúng palette.
- Đổi chế độ khi đang có câu trả lời stream: thread không mất.

- [ ] **Step 5: Commit**

```bash
git add HANDOFF.md portfolio/README.md
git commit -m "docs: record agent-first shell decisions"
```
