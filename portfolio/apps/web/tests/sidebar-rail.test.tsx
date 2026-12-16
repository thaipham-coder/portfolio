import type { Post } from '@thaipham-coder/blog';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import { Sidebar } from '@/components/sidebar';
import { profile } from '@/data/profile';

const posts: Post[] = [];
const providerProps = { profile, posts, onOpenBooking: vi.fn() };

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false, media: query, onchange: null,
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

/** Renders the shell, collapses the sidebar, and returns the rail plus the mode spy. */
function renderRail(mode: 'agent' | 'page' = 'agent') {
  const onModeChange = vi.fn();
  render(
    <AgentConsoleProvider {...providerProps}>
      <SidebarProvider>
        <Sidebar mode={mode} onModeChange={onModeChange} activeSection="about" onNavigate={vi.fn()} />
      </SidebarProvider>
    </AgentConsoleProvider>,
  );
  fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  const rail = document.querySelector('[data-testid="sidebar-rail"]') as HTMLElement;
  return { rail, onModeChange };
}

it('rail thu gọn vẫn có mode, theme, avatar và New chat', () => {
  const { rail } = renderRail('agent');
  expect(rail).toBeTruthy();
  expect(within(rail).getByRole('button', { name: 'Agent' })).toBeTruthy();
  expect(within(rail).getByRole('button', { name: 'Trang' })).toBeTruthy();
  expect(within(rail).getByRole('button', { name: 'Đổi giao diện' })).toBeTruthy();
  expect(within(rail).getByText('PT')).toBeTruthy();
  expect(within(rail).getByRole('button', { name: 'New chat' })).toBeTruthy();
});

it('rail phản ánh mode đang active và báo mode mới khi bấm', () => {
  const { rail, onModeChange } = renderRail('agent');
  expect(within(rail).getByRole('button', { name: 'Agent' }).getAttribute('aria-pressed')).toBe('true');
  expect(within(rail).getByRole('button', { name: 'Trang' }).getAttribute('aria-pressed')).toBe('false');

  fireEvent.click(within(rail).getByRole('button', { name: 'Trang' }));

  expect(onModeChange).toHaveBeenCalledWith('page');
});

it('rail ở page mode không có New chat', () => {
  const { rail } = renderRail('page');
  expect(within(rail).getByRole('button', { name: 'Trang' }).getAttribute('aria-pressed')).toBe('true');
  expect(within(rail).queryByRole('button', { name: 'New chat' })).toBeNull();
});

it('sidebar mở rộng ở page mode hiện "On this page"', () => {
  render(
    <AgentConsoleProvider {...providerProps}>
      <SidebarProvider>
        <Sidebar mode="page" onModeChange={vi.fn()} activeSection="about" onNavigate={vi.fn()} />
      </SidebarProvider>
    </AgentConsoleProvider>,
  );
  expect(screen.getByText('On this page')).toBeTruthy();
});

it('inset content là card surface, sidebar frame không trắng', () => {
  render(
    <AgentConsoleProvider {...providerProps}>
      <SidebarProvider>
        <Sidebar mode="page" onModeChange={vi.fn()} activeSection="about" onNavigate={vi.fn()} />
      </SidebarProvider>
    </AgentConsoleProvider>,
  );
  const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  expect(sidebar.getAttribute('data-variant')).toBe('inset');
});
