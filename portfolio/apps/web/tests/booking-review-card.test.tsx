import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { BookingReviewCard } from '@/components/agent/booking-review-card';

afterEach(cleanup);

const FIELDS = {
  date: '2026-12-20',
  time: '09:30',
  name: 'Nguyễn An',
  email: 'an@example.com',
  notes: 'Gọi trước khi tới',
};

function renderCard(overrides: { onConfirm?: () => void; onEdit?: () => void } = {}) {
  const onConfirm = overrides.onConfirm ?? vi.fn();
  const onEdit = overrides.onEdit ?? vi.fn();
  render(<BookingReviewCard fields={FIELDS} onConfirm={onConfirm} onEdit={onEdit} />);
  return { onConfirm, onEdit };
}

it('hiển thị đủ thông tin đặt lịch để khách xem lại', () => {
  renderCard();

  for (const value of Object.values(FIELDS)) {
    expect(screen.getByText(value)).toBeTruthy();
  }
});

it('bấm Đồng ý gọi onConfirm, không gọi onEdit', () => {
  const { onConfirm, onEdit } = renderCard();

  fireEvent.click(screen.getByRole('button', { name: 'Đồng ý' }));

  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onEdit).not.toHaveBeenCalled();
});

it('bấm Chỉnh sửa gọi onEdit, không gọi onConfirm', () => {
  const { onConfirm, onEdit } = renderCard();

  fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa' }));

  expect(onEdit).toHaveBeenCalledTimes(1);
  expect(onConfirm).not.toHaveBeenCalled();
});

it('không hiện dòng ghi chú khi không có ghi chú', () => {
  const { date, time, name, email } = FIELDS;
  render(
    <BookingReviewCard fields={{ date, time, name, email }} onConfirm={vi.fn()} onEdit={vi.fn()} />,
  );

  expect(screen.queryByText('Ghi chú')).toBeNull();
});
