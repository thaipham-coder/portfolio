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
