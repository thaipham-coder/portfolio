import { describe, expect, it } from 'vitest';
import { resolveSlot } from '@/lib/resolve-slot';

const slots = [
  { start: '2026-12-14T12:00:00.000Z', end: '2026-12-14T12:30:00.000Z', available: true },
  { start: '2026-12-14T12:30:00.000Z', end: '2026-12-14T13:00:00.000Z', available: false },
];

describe('resolveSlot', () => {
  it('khớp giờ hiển thị theo timezone', () => {
    expect(resolveSlot(slots, '19:00', 'Asia/Ho_Chi_Minh').start).toBe(slots[0].start);
  });
  it('báo lỗi khi giờ không available', () => {
    expect(() => resolveSlot(slots, '19:30', 'Asia/Ho_Chi_Minh')).toThrow(/không còn trống/);
  });
  it('báo lỗi khi chưa có slot', () => {
    expect(() => resolveSlot([], '19:00', 'Asia/Ho_Chi_Minh')).toThrow(/chưa tải/);
  });
});
