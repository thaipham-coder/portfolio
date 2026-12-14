import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/app-shell';

const pathname = vi.hoisted(() => ({ value: '/' }));
const viewport = vi.hoisted(() => ({ mobile: false }));
vi.mock('next/navigation', () => ({
  usePathname: () => pathname.value,
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock('@ai-sdk/react', () => ({
  useChat: () => ({ messages: [], sendMessage: vi.fn(), addToolOutput: vi.fn(), setMessages: vi.fn(), status: 'ready', stop: vi.fn() }),
}));

beforeEach(() => {
  pathname.value = '/';
  viewport.mobile = false;
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: viewport.mobile && query.includes('max-width'),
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

  it('drawer mobile tự đóng khi pathname đổi sau khi điều hướng', () => {
    const { rerender } = renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'Mở menu' }));
    expect(screen.getByTestId('mobile-drawer')).toBeTruthy();
    pathname.value = '/blog';
    rerender(<AppShell><section id="about">Nội dung về tôi</section></AppShell>);
    expect(screen.queryByTestId('mobile-drawer')).toBeNull();
  });

  it('hiện mode switch trên header ở màn hình hẹp', () => {
    viewport.mobile = true;
    renderShell();
    expect(screen.getByRole('banner').querySelector('[role="tablist"]')).toBeTruthy();
  });

  it('không hiện mode switch trên header ở màn hình rộng', () => {
    renderShell();
    expect(screen.getByRole('banner').querySelector('[role="tablist"]')).toBeNull();
  });

  it('“On this page” chỉ có ở / và cuộn tới section', () => {
    renderShell();
    fireEvent.click(screen.getByRole('tab', { name: 'Trang' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dự án' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
