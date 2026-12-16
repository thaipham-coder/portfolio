import { expect, it } from 'vitest';
import { followUpsFor } from '@/components/agent/follow-ups';

it('gợi ý theo tool chạy cuối cùng có mapping', () => {
  expect(followUpsFor(['get_profile', 'get_projects'])).toEqual([
    'Kinh nghiệm của bạn?',
    'Có bài blog nào mới?',
    'Cách đặt lịch?',
  ]);
});

it('tool lạ không góp gợi ý và tool sau ghi đè tool trước', () => {
  expect(followUpsFor(['go', 'theme'])).toEqual([]);
  expect(followUpsFor(['search_blog', 'get_availability'])).toEqual([
    'Xem lịch trống ngày mai?',
    'Dự án nổi bật nhất?',
    'Cách đặt lịch?',
  ]);
});

it('gợi ý tối đa 3, không trùng', () => {
  const out = followUpsFor(['get_experience', 'get_experience']);
  expect(out.length).toBeLessThanOrEqual(3);
  expect(new Set(out).size).toBe(out.length);
  expect(out).toContain('Dự án nổi bật nhất?');
});

it('không có tool thì không gợi ý', () => {
  expect(followUpsFor([])).toEqual([]);
});

it('không nhận key kế thừa của Object', () => {
  expect(followUpsFor(['toString', 'constructor'])).toEqual([]);
});
