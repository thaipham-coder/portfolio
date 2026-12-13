import { cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingSection } from '@/components/booking-section';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

const scrollIntoView = vi.fn();

beforeEach(() => {
  push.mockReset();
  scrollIntoView.mockReset();

  // jsdom has no scrolling, so install a spyable stub.
  Element.prototype.scrollIntoView = scrollIntoView;

  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ slots: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
});

describe('BookingAgentControl', () => {
  it('open điều hướng tới /book và scroll đúng form vào view', async () => {
    const agent = createAgent();
    const { container } = render(<BookingSection />);

    const anchor = container.querySelector('[data-agent-anchor="booking"]');
    expect(anchor).not.toBeNull();
    expect(screen.getByRole('group', { name: 'Đặt lịch' })).toBe(anchor);

    const result = await agent.act({
      steps: [{ ref: 'Đặt lịch', action: 'open' }],
    });

    expect(result.error).toBeUndefined();
    expect(result.ok).toBe(true);
    expect(push).toHaveBeenCalledWith('/book');
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(scrollIntoView.mock.contexts[0]).toBe(anchor);
  });
});
