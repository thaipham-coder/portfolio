// @vitest-environment jsdom
import { cleanup, render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reduced = vi.hoisted(() => ({ current: true }));

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  return { ...actual, useReducedMotion: () => reduced.current };
});

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../src';

afterEach(() => {
  cleanup();
  reduced.current = true;
});

function tooltip(open: boolean) {
  return (
    <TooltipProvider>
      <Tooltip open={open}>
        <TooltipTrigger>Hover</TooltipTrigger>
        <TooltipContent>Gợi ý</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const content = () => document.querySelector('[data-slot="tooltip-content"]');

describe('Tooltip với Motion', () => {
  it('mở thì hiện nội dung', () => {
    render(tooltip(true));
    expect(screen.getByText('Gợi ý')).toBeTruthy();
  });

  it('giữ content trong DOM trong lúc chạy exit animation', async () => {
    reduced.current = false;
    const { rerender } = render(tooltip(true));
    rerender(tooltip(false));
    expect(content()).not.toBeNull();
    await waitForElementToBeRemoved(content, { timeout: 3000 });
  });

  it('reduced motion: đóng là gỡ ngay', async () => {
    const { rerender } = render(tooltip(true));
    rerender(tooltip(false));
    await waitForElementToBeRemoved(content);
  });
});
