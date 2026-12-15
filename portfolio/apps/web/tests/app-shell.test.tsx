import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
  Element.prototype.scrollIntoView = vi.fn();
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

function renderShell() {
  return render(
    <AppShell>
      <section id="about">Nội dung về tôi</section>
      <section id="projects">Nội dung dự án</section>
    </AppShell>,
  );
}

function sidebar() {
  return document.querySelector('[data-slot="sidebar"]') as HTMLElement;
}

describe('AppShell', () => {
  it('mở ở chế độ Agent trên / và ẩn nội dung trang nhưng vẫn mount', () => {
    renderShell();
    const content = screen.getByText('Nội dung về tôi').closest('[data-page-content]') as HTMLElement;
    expect(content.hidden).toBe(true);
    expect(content.hasAttribute('inert')).toBe(true);
    expect(screen.getByLabelText('Lệnh')).toBeTruthy();
  });

  it('chuyển sang Trang: hiện nội dung + footer', () => {
    renderShell();
    fireEvent.click(within(sidebar()).getByRole('button', { name: 'Trang' }));
    const content = screen.getByText('Nội dung về tôi').closest('[data-page-content]') as HTMLElement;
    expect(content.hidden).toBe(false);
    expect(screen.getByRole('contentinfo')).toBeTruthy();
  });

  it('bật Agent trên route khác không đổi nội dung route', () => {
    pathname.value = '/blog';
    renderShell();
    fireEvent.click(within(sidebar()).getByRole('button', { name: 'Agent' }));
    expect(screen.getByLabelText('Lệnh')).toBeTruthy();
    expect(screen.getByText('Nội dung về tôi')).toBeTruthy(); // vẫn mount, chỉ ẩn
  });

  it('mặc định Trang trên route khác và đổi mode khi pathname đổi', () => {
    pathname.value = '/blog';
    const { rerender } = renderShell();
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Trang' }).getAttribute('aria-pressed'),
    ).toBe('true');
    pathname.value = '/';
    rerender(
      <AppShell>
        <section id="about">Nội dung về tôi</section>
      </AppShell>,
    );
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Agent' }).getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('Ctrl+B thu gọn sidebar qua SidebarProvider', () => {
    renderShell();
    const root = sidebar();
    expect(root.getAttribute('data-state')).toBe('expanded');
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(root.getAttribute('data-state')).toBe('collapsed');
  });

  it('hai mode switch (header + sidebar) luôn cùng trạng thái', () => {
    renderShell();
    fireEvent.click(within(sidebar()).getByRole('button', { name: 'Trang' }));
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Trang' }).getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('Ctrl+B vẫn toggle khi focus ở ô nhập lệnh', () => {
    renderShell();
    const input = screen.getByLabelText('Lệnh');
    input.focus();
    fireEvent.keyDown(input, { key: 'b', ctrlKey: true });
    expect(sidebar().getAttribute('data-state')).toBe('collapsed');
  });

  it('sidebar thu gọn hiển thị rail với mode, theme, avatar; nav/social chỉ khi mở rộng', () => {
    renderShell();
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    const rail = document.querySelector('[data-testid="sidebar-rail"]') as HTMLElement;
    expect(rail).toBeTruthy();
    expect(within(rail).getByRole('button', { name: 'Agent' })).toBeTruthy();
    expect(within(rail).getByRole('button', { name: 'Trang' })).toBeTruthy();
    expect(within(rail).getByRole('button', { name: 'Đổi giao diện' })).toBeTruthy();
    expect(within(rail).getByText('PT')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'GitHub' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Notion' })).toBeNull();
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(screen.getByRole('button', { name: 'GitHub' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Notion' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Kinh nghiem' })).toBeTruthy();
  });

  it('drawer mobile: một dialog, mở bằng trigger, đóng bằng nút Close', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 });
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'Mở menu' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('drawer mobile đóng sau khi chuyển route', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 });
    const { rerender } = renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'Mở menu' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    pathname.value = '/blog';
    rerender(
      <AppShell>
        <section id="about">Nội dung về tôi</section>
      </AppShell>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('agent layer bắt đầu dưới header mobile để header vẫn bấm được', () => {
    renderShell();
    // jsdom không có layout/hit-testing: pin hợp đồng class của hai lớp.
    expect(screen.getByRole('banner').className).toContain('h-14');
    const layer = document.querySelector('[data-agent-surface]') as HTMLElement;
    expect(layer.className).toContain('top-14');
    expect(layer.className).toContain('md:top-0');
  });

  it('nút footer chuyển sang Agent và focus ô nhập', () => {
    renderShell();
    const wrapper = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
    fireEvent.click(within(wrapper).getByRole('button', { name: 'Trang' }));
    fireEvent.click(screen.getByRole('button', { name: /Chat với agent/ }));
    expect(screen.getByLabelText('Lệnh')).toBe(document.activeElement);
  });

  it('“On this page” chỉ có ở / và cuộn tới section', () => {
    renderShell();
    fireEvent.click(within(sidebar()).getByRole('button', { name: 'Trang' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dự án' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('chỉ còn một nút đổi giao diện (header mobile), đã bỏ nút nổi ở nội dung', () => {
    renderShell();
    expect(screen.getAllByRole('button', { name: 'Đổi giao diện' })).toHaveLength(1);
  });

  it('sidebar footer credit shadcn/ui và Vercel có link trang chủ', () => {
    renderShell();
    expect(screen.getByRole('link', { name: 'shadcn/ui' }).getAttribute('href')).toBe('https://ui.shadcn.com');
    expect(screen.getByRole('link', { name: 'Vercel' }).getAttribute('href')).toBe('https://vercel.com');
  });
});
