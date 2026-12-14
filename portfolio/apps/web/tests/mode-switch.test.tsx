import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ModeSwitch } from '@/components/mode-switch';

afterEach(cleanup);

it('báo mode mới và phản ánh mode hiện tại', () => {
  const onChange = vi.fn();
  const { rerender } = render(<ModeSwitch mode="agent" onChange={onChange} />);
  expect(screen.getByRole('button', { name: 'Agent' }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: 'Trang' }));
  expect(onChange).toHaveBeenCalledWith('page');
  rerender(<ModeSwitch mode="page" onChange={onChange} />);
  expect(screen.getByRole('button', { name: 'Trang' }).getAttribute('aria-pressed')).toBe('true');
});

it('không bỏ chọn khi bấm lại mode đang active', () => {
  const onChange = vi.fn();
  render(<ModeSwitch mode="agent" onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Agent' }));
  expect(onChange).not.toHaveBeenCalled();
});
