import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { Post } from '@thaipham-coder/blog';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/app-shell';
import { SampleBookingSheet } from '@/components/sample/booking-sheet';
import { profile } from '@/data/profile';

const posts: Post[] = [];

vi.mock('@ai-sdk/react', () => ({
  useChat: () => ({ messages: [], sendMessage: vi.fn(), addToolOutput: vi.fn(), setMessages: vi.fn(), status: 'ready', stop: vi.fn() }),
}));

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
  Element.prototype.scrollIntoView = vi.fn();
  // BookingSection loads availability after mount: keep the request pending so
  // the test never resolves it into a state update outside act().
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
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

function sidebar() {
  return document.querySelector('[data-slot="sidebar"]') as HTMLElement;
}

it('mặc định chạy bề mặt mới', () => {
  render(<AppShell profile={profile} posts={posts} />);
  expect(within(sidebar()).getByText('Phạm Hồng Thái')).toBeTruthy();
});

it('CTA Hỏi trợ lý chỉ chuyển sang Trợ lý, không focus ô nhập', () => {
  render(<AppShell profile={profile} posts={posts} />);
  fireEvent.click(within(sidebar()).getByRole('button', { name: 'Trang' }));
  fireEvent.click(screen.getAllByRole('button', { name: /Hỏi trợ lý/ })[0]);
  const input = screen.getByLabelText('Lệnh');
  expect(input).toBeTruthy();
  expect(document.activeElement).not.toBe(input);
});

it('CTA Hỏi trợ lý không focus lại ô nhập khi focusToken đã dùng trước đó', async () => {
  render(<AppShell profile={profile} posts={posts} />);
  fireEvent.keyDown(window, { key: '/' });
  expect(document.activeElement).toBe(screen.getByLabelText('Lệnh'));
  fireEvent.click(within(sidebar()).getByRole('button', { name: 'Trang' }));
  // đợi hiệu ứng exit (nếu có) hoàn tất, rồi bỏ focus như browser làm với vùng inert
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 400));
  });
  (document.activeElement as HTMLElement | null)?.blur();
  fireEvent.click(screen.getAllByRole('button', { name: /Hỏi trợ lý/ })[0]);
  expect(document.activeElement).not.toBe(screen.getByLabelText('Lệnh'));
});

it('booking sheet mở được trong chế độ mẫu và đóng bằng nút Close', () => {
  const onOpenChange = vi.fn();
  render(<SampleBookingSheet open onOpenChange={onOpenChange} />);
  expect(screen.getByRole('dialog')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  // Base UI gọi onOpenChange(open, eventDetails): chỉ cần tham số đầu.
  expect(onOpenChange).toHaveBeenCalled();
  expect(onOpenChange.mock.calls[0][0]).toBe(false);
});
