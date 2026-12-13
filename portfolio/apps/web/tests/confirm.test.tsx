import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ConfirmProvider, useConfirmRequest } from '@/agent/confirm';

afterEach(cleanup);

function Trigger({ onResult }: { onResult: (v: boolean) => void }) {
  const confirm = useConfirmRequest();
  return <button onClick={async () => onResult(await confirm({ component: 'booking-submit', action: 'submit', confirm: 'Xác nhận đặt lịch' }))}>Gọi</button>;
}

it('hủy dialog trả về false', async () => {
  const onResult = vi.fn();
  render(<ConfirmProvider><Trigger onResult={onResult} /></ConfirmProvider>);
  fireEvent.click(screen.getByText('Gọi'));
  expect(await screen.findByText('Xác nhận đặt lịch')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
  await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
});

it('xác nhận dialog trả về true', async () => {
  const onResult = vi.fn();
  render(<ConfirmProvider><Trigger onResult={onResult} /></ConfirmProvider>);
  fireEvent.click(screen.getByText('Gọi'));
  fireEvent.click(await screen.findByRole('button', { name: 'Cho phép' }));
  await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
});

it('đóng dialog bằng Esc trả về false', async () => {
  const onResult = vi.fn();
  render(<ConfirmProvider><Trigger onResult={onResult} /></ConfirmProvider>);
  fireEvent.click(screen.getByText('Gọi'));
  await screen.findByText('Xác nhận đặt lịch');
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
  await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
});

it('provider unmount trả về false cho request đang chờ', async () => {
  const onResult = vi.fn();
  const { unmount } = render(<ConfirmProvider><Trigger onResult={onResult} /></ConfirmProvider>);
  fireEvent.click(screen.getByText('Gọi'));
  await screen.findByText('Xác nhận đặt lịch');
  unmount();
  await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
});
