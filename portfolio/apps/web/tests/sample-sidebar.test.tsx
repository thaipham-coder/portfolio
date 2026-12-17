import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import { SampleSidebar } from '@/components/sample/sidebar';
import { SAMPLE_SECTIONS } from '@/data/sample/sections';

// SessionsList và rail cần AgentConsoleProvider; test này chỉ quan tâm bố cục sidebar.
vi.mock('@/components/sidebar', () => ({
  SessionsList: () => <p>sessions</p>,
}));
vi.mock('@/components/agent/use-agent-console', () => ({
  useAgentConsole: () => ({ newChat: vi.fn() }),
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

it('hiện identity mẫu và pill Agent/Trang', () => {
  renderSidebar();
  expect(screen.getByText('Aayan Mishra')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Agent' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Trang' })).toBeTruthy();
});

it('page mode liệt kê 7 section mẫu và điều hướng khi bấm', () => {
  const onNavigate = vi.fn();
  renderSidebar('page', vi.fn(), onNavigate);
  const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  for (const section of SAMPLE_SECTIONS) {
    expect(within(sidebar).getByText(section.label)).toBeTruthy();
  }
  fireEvent.click(within(sidebar).getByText('Projects'));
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
