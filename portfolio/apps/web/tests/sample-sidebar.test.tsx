import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import { SampleSidebar } from '@/components/sample/sidebar';
import { SITE_SECTIONS } from '@/data/site';

// Rail cần AgentConsoleProvider; test này chỉ quan tâm bố cục sidebar.
vi.mock('@/components/agent/use-agent-console', () => ({
  useAgentConsole: () => ({ sessions: [], activeId: null, newChat: vi.fn(), selectChat: vi.fn(), deleteChat: vi.fn() }),
}));

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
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

function renderSidebar(mode: 'agent' | 'page' = 'page', onModeChange = vi.fn(), onNavigate = vi.fn()) {
  return render(
    <SidebarProvider>
      <SampleSidebar
        mode={mode}
        onModeChange={onModeChange}
        activeSection="about"
        onNavigate={onNavigate}
      />
    </SidebarProvider>,
  );
}

it('hiện identity thật và pill Trợ lý/Trang', () => {
  renderSidebar();
  expect(screen.getByText('Phạm Hồng Thái')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Trợ lý' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Trang' })).toBeTruthy();
});

it('page mode liệt kê 8 section thật và điều hướng khi bấm', () => {
  const onNavigate = vi.fn();
  renderSidebar('page', vi.fn(), onNavigate);
  const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  for (const section of SITE_SECTIONS) {
    expect(within(sidebar).getByText(section.label)).toBeTruthy();
  }
  fireEvent.click(within(sidebar).getByText('Dự án'));
  expect(onNavigate).toHaveBeenCalledWith('projects');
});

it('bấm Trang gọi onModeChange(page)', () => {
  const onModeChange = vi.fn();
  renderSidebar('agent', onModeChange);
  fireEvent.click(screen.getAllByRole('button', { name: 'Trang' })[0]);
  expect(onModeChange).toHaveBeenCalledWith('page');
});

it('thu gọn hiện rail mẫu', () => {
  renderSidebar();
  fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  expect(document.querySelector('[data-testid="sample-sidebar-rail"]')).toBeTruthy();
});
