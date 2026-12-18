import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleContactSection, SamplePageFooter } from '@/components/sample/page/contact';
import { profile } from '@/data/profile';
import { SITE } from '@/data/site';

afterEach(cleanup);

it('contact hiện địa điểm, quote, socials và nút đặt lịch; không mailto', () => {
  const onOpenBooking = vi.fn();
  render(<SampleContactSection onOpenBooking={onOpenBooking} />);
  expect(screen.getByText(/Quận 7/)).toBeTruthy();
  expect(screen.getByText(/Asia\/Ho_Chi_Minh/)).toBeTruthy();
  expect(screen.getByText(profile.quote)).toBeTruthy();
  expect(screen.getByRole('link', { name: /GitHub/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Đặt lịch trò chuyện/ }));
  expect(onOpenBooking).toHaveBeenCalledOnce();
  expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
});

it('mở QR Zalo trong dialog và đóng được', async () => {
  render(<SampleContactSection onOpenBooking={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: /Zalo/ }));
  expect(screen.getByRole('dialog')).toBeTruthy();
  expect(screen.getByText('Liên hệ qua Zalo')).toBeTruthy();
  const qr = screen.getByRole('img', { name: `Mã QR Zalo của ${profile.name}` });
  expect(qr.getAttribute('src')).toBe(SITE.zaloQr.src);
  fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

it('footer chỉ chuyển tab agent khi bấm', () => {
  const onAskAgent = vi.fn();
  render(<SamplePageFooter onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getByRole('button', { name: /Chat với trợ lý/ }));
  expect(onAskAgent).toHaveBeenCalledOnce();
});
