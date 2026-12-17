import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleComposer } from '@/components/sample/agent/composer';
import { SampleWelcome } from '@/components/sample/agent/welcome';
import { STARTER_PROMPTS } from '@/components/agent/starter-prompts';

afterEach(cleanup);

it('welcome hiện lời chào của agent người dùng và gửi starter', () => {
  const onSubmit = vi.fn();
  render(<SampleWelcome onSubmit={onSubmit} />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
    'Xin chào, mình là agent của Hồng Thái.',
  );
  fireEvent.click(screen.getByRole('button', { name: STARTER_PROMPTS[0].label }));
  expect(onSubmit).toHaveBeenCalledWith(STARTER_PROMPTS[0].label);
});

it('composer gửi khi Enter, giữ Shift+Enter xuống dòng', () => {
  const onSubmit = vi.fn();
  render(<SampleComposer value="xin chào" onValueChange={() => {}} onSubmit={onSubmit} busy={false} />);
  const input = screen.getByLabelText('Lệnh');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSubmit).toHaveBeenCalledOnce();
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
  expect(onSubmit).toHaveBeenCalledOnce();
});

it('khi busy hiện nút dừng và gọi onStop', () => {
  const onStop = vi.fn();
  render(<SampleComposer value="" onValueChange={() => {}} onSubmit={() => {}} busy onStop={onStop} />);
  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
  expect(onStop).toHaveBeenCalledOnce();
});
