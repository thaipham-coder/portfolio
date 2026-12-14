import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { TaskLine } from '@/components/agent/task-line';
import { ToolLine } from '@/components/agent/tool-line';

afterEach(cleanup);

it('tool part input-available hiện đang chạy, không phải lỗi', () => {
  const { container } = render(<ToolLine part={{ type: 'tool-snapshot', state: 'input-available', input: {} }} streaming />);
  expect(container.textContent).toContain('Đang chạy');
  expect(container.textContent).not.toContain('Lỗi');
});

it('approval-requested là Item, không có nút duyệt trùng AlertDialog', () => {
  render(<ToolLine part={{ type: 'tool-book_submit', state: 'approval-requested', approval: {} }} streaming={false} />);
  expect(screen.getByText('Chờ xác nhận')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^(approve|deny|cho phép|từ chối)$/i })).toBeNull();
});

it('stage của lệnh render thành Trace line', () => {
  const { container } = render(<TaskLine events={[{ stage: 'collecting', label: 'Đang lấy dữ liệu trang...' }]} />);
  expect(container.textContent).toContain('Đang lấy dữ liệu trang...');
});
