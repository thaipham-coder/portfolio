import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ToolLine } from '@/components/agent/tool-line';

afterEach(cleanup);

// One row per state in `describeToolPart`'s table (approval-requested has its
// own Item branch and is covered below).
it.each([
  ['input-streaming', 'Đang chạy ...'],
  ['input-available', 'Đang chạy ...'],
  ['output-available', 'Hoàn tất'],
  ['output-error', 'Có lỗi xảy ra'],
  ['approval-responded', 'Đã xác nhận'],
  ['output-denied', 'Đã từ chối'],
  ['state-tương-lai', 'Đang xử lý'],
] as const)('tool part %s hiện nhãn %s', (state, label) => {
  const { container } = render(
    <ToolLine part={{ type: 'tool-snapshot', state }} streaming={false} />,
  );
  expect(container.textContent).toContain(label);
});

it('tool part approval-responded bị từ chối hiện Đã từ chối', () => {
  const { container } = render(
    <ToolLine
      part={{ type: 'tool-book_submit', state: 'approval-responded', approval: { approved: false } }}
      streaming={false}
    />,
  );
  expect(container.textContent).toContain('Đã từ chối');
});

it('tool part output-error hiện errorText', () => {
  const { container } = render(
    <ToolLine part={{ type: 'tool-snapshot', state: 'output-error', errorText: 'Timeout' }} streaming={false} />,
  );
  expect(container.textContent).toContain('Timeout');
});

it('tool part input-available hiện đang chạy, không phải lỗi', () => {
  const { container } = render(<ToolLine part={{ type: 'tool-snapshot', state: 'input-available', input: {} }} streaming />);
  expect(container.textContent).toContain('Đang chạy ...');
  expect(container.textContent).not.toContain('Có lỗi xảy ra');
});

it('approval-requested là Item, không có nút duyệt trùng AlertDialog', () => {
  render(<ToolLine part={{ type: 'tool-book_submit', state: 'approval-requested', approval: {} }} streaming={false} />);
  expect(screen.getByText('Chờ xác nhận')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^(approve|deny|cho phép|từ chối)$/i })).toBeNull();
});
