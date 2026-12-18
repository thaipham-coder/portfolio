// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reduced = vi.hoisted(() => ({ current: false }));

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  return { ...actual, useReducedMotion: () => reduced.current };
});

import { useMotionPresets } from '../src/lib/motion';

afterEach(() => {
  reduced.current = false;
});

describe('useMotionPresets', () => {
  it('dùng spring và scale khi không giảm chuyển động', () => {
    const { result } = renderHook(() => useMotionPresets());
    expect(result.current.popupTransition).toMatchObject({ type: 'spring' });
    expect(result.current.popupVariants.closed).toHaveProperty('scale', 0.95);
  });

  it('chỉ còn fade tức thời khi prefers-reduced-motion', () => {
    reduced.current = true;
    const { result } = renderHook(() => useMotionPresets());
    expect(result.current.popupTransition).toEqual({ duration: 0 });
    expect(result.current.popupVariants.closed).toEqual({ opacity: 0 });
  });

  it('trả về cùng reference giữa các render để Motion không restart animation', () => {
    const { result, rerender } = renderHook(() => useMotionPresets());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
