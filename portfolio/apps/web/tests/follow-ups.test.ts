import { expect, it } from 'vitest';
import { followUpsFor } from '@/components/agent/follow-ups';

it('gợi ý theo tool đã chạy, tối đa 3 và không trùng', () => {
  const out = followUpsFor(['filter', 'filter', 'book']);
  expect(out.length).toBeLessThanOrEqual(3);
  expect(new Set(out).size).toBe(out.length);
  expect(out).toContain('Bỏ lọc dự án');
});

it('không còn gợi ý cho tool điều hướng đã bỏ', () => {
  expect(followUpsFor(['go', 'open'])).toEqual([]);
});

it('không có tool thì không gợi ý', () => {
  expect(followUpsFor([])).toEqual([]);
});
