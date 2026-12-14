import { cleanup, fireEvent, render, within } from '@testing-library/react';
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
