import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ToolLine } from '@/components/agent/tool-line';

afterEach(cleanup);

const executed = {
  type: 'tool-theme',
  toolName: 'theme',
  state: 'output-available',
  input: { value: 'dark' },
  output: { summary: 'Đã đổi giao diện', detail: { theme: 'dark' } },
};

it('chỉ hiện summary, payload nằm sau toggle Chi tiết kỹ thuật', () => {
  render(<ToolLine part={executed} streaming={false} />);

  expect(screen.getByText('Đã đổi giao diện')).toBeTruthy();
  expect(screen.queryByText(/dark/)).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: /Chi tiết kỹ thuật/ }));

  expect(screen.getByText(/dark/)).toBeTruthy();
});

it('Chi tiết kỹ thuật vẫn đóng khi đang streaming', () => {
  render(<ToolLine part={executed} streaming />);

  expect(screen.getByText('Đã đổi giao diện')).toBeTruthy();
  expect(screen.queryByText(/dark/)).toBeNull();
});

it('output cũ không có summary vẫn nằm sau toggle', () => {
  render(
    <ToolLine
      part={{ type: 'tool-snapshot', toolName: 'snapshot', state: 'output-available', output: [{ ref: 'c1' }] }}
      streaming={false}
    />,
  );

  expect(screen.queryByText(/c1/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /Chi tiết kỹ thuật/ }));
  expect(screen.getByText(/c1/)).toBeTruthy();
});
