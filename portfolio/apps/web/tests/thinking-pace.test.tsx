import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useThinkingPace } from '@/components/agent/use-thinking-pace';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('giữ 600ms trước khi cho hiện token đầu', () => {
  const { result, rerender } = renderHook(({ active }) => useThinkingPace(active), { initialProps: { active: true } });
  expect(result.current).toBe(false);
  act(() => vi.advanceTimersByTime(599));
  rerender({ active: true });
  expect(result.current).toBe(false);
  act(() => vi.advanceTimersByTime(1));
  rerender({ active: true });
  expect(result.current).toBe(true);
});

it('không chờ khi không active', () => {
  const { result } = renderHook(() => useThinkingPace(false));
  expect(result.current).toBe(true);
});

it('kích hoạt lại thì chờ lại từ đầu', () => {
  const { result, rerender } = renderHook(({ active }) => useThinkingPace(active), { initialProps: { active: true } });
  act(() => vi.advanceTimersByTime(600));
  rerender({ active: true });
  expect(result.current).toBe(true);
  rerender({ active: false });
  expect(result.current).toBe(true);
  rerender({ active: true });
  expect(result.current).toBe(false);
  act(() => vi.advanceTimersByTime(600));
  rerender({ active: true });
  expect(result.current).toBe(true);
});
