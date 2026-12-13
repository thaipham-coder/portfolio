import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearAgentHighlights, highlightAgentTarget } from '@/agent/highlight';

function target(ref: string): HTMLDivElement {
  const element = document.createElement('div');
  element.setAttribute('data-agent-ref', ref);
  document.body.append(element);
  return element;
}

afterEach(() => {
  clearAgentHighlights();
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('highlightAgentTarget', () => {
  it('marks only the element with the matching ref, then clears after the duration', () => {
    vi.useFakeTimers();
    const filter = target('Lọc dự án');
    const theme = target('Giao diện');

    highlightAgentTarget('Lọc dự án', 20);

    expect(filter.hasAttribute('data-agent-active')).toBe(true);
    expect(theme.hasAttribute('data-agent-active')).toBe(false);

    vi.advanceTimersByTime(20);

    expect(filter.hasAttribute('data-agent-active')).toBe(false);
  });

  it('keeps the highlight for 600ms by default', () => {
    vi.useFakeTimers();
    const booking = target('Đặt lịch');

    highlightAgentTarget('Đặt lịch');

    vi.advanceTimersByTime(599);
    expect(booking.hasAttribute('data-agent-active')).toBe(true);

    vi.advanceTimersByTime(1);
    expect(booking.hasAttribute('data-agent-active')).toBe(false);
  });

  it('clearAgentHighlights removes the highlight before the timer fires', () => {
    vi.useFakeTimers();
    const submit = target('booking-submit');

    highlightAgentTarget('booking-submit', 600);
    clearAgentHighlights();

    expect(submit.hasAttribute('data-agent-active')).toBe(false);

    vi.advanceTimersByTime(600);
    expect(submit.hasAttribute('data-agent-active')).toBe(false);
  });

  it('does nothing when no element matches the ref', () => {
    vi.useFakeTimers();
    const nav = target('Dieu huong trang');

    highlightAgentTarget('Giao diện', 20);
    vi.advanceTimersByTime(20);

    expect(nav.hasAttribute('data-agent-active')).toBe(false);
  });
});
