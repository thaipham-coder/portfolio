import { expect, it } from 'vitest';
import { followUpsFor } from '@/components/agent/follow-ups';

it('gợi ý theo tool đã chạy, tối đa 3 và không trùng', () => {
  const out = followUpsFor(['go', 'go', 'filter', 'book']);
  expect(out.length).toBeLessThanOrEqual(3);
  expect(new Set(out).size).toBe(out.length);
  expect(out).toContain('Xem blog của bạn');
});

it('không có tool thì không gợi ý', () => {
  expect(followUpsFor([])).toEqual([]);
});
