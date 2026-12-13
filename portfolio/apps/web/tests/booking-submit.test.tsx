import { cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BookingSubmitControl } from '@/agent/primitives/booking-submit-control';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('BookingSubmitControl', () => {
  it('submit chỉ gọi requestSubmit sau khi allow đồng ý', async () => {
    const requestSubmit = vi
      .spyOn(HTMLFormElement.prototype, 'requestSubmit')
      .mockImplementation(() => {});
    const allow = vi.fn(async () => false);
    const bridgeAllow = vi.fn(() => true);

    // The bridge approves the step; the injected gate stands in for its answer.
    const agent = createAgent({ allow: bridgeAllow });
    render(
      <form>
        <BookingSubmitControl allowOverride={allow} />
      </form>,
    );

    await agent.act({ steps: [{ ref: 'Xác nhận đặt lịch', action: 'submit' }] });

    expect(bridgeAllow).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'booking-submit',
        action: 'submit',
        confirm: 'Xác nhận đặt lịch',
      }),
      expect.anything(),
    );
    expect(allow).toHaveBeenCalledWith({
      component: 'booking-submit',
      action: 'submit',
      confirm: 'Xác nhận đặt lịch',
    });
    expect(requestSubmit).not.toHaveBeenCalled();

    allow.mockResolvedValue(true);
    await agent.act({ steps: [{ ref: 'Xác nhận đặt lịch', action: 'submit' }] });

    expect(requestSubmit).toHaveBeenCalledTimes(1);
  });

  it('không có allowOverride thì submit khi bridge đã duyệt', async () => {
    const requestSubmit = vi
      .spyOn(HTMLFormElement.prototype, 'requestSubmit')
      .mockImplementation(() => {});

    const agent = createAgent({ allow: () => true });
    render(
      <form>
        <BookingSubmitControl />
      </form>,
    );

    await agent.act({ steps: [{ ref: 'Xác nhận đặt lịch', action: 'submit' }] });

    expect(requestSubmit).toHaveBeenCalledTimes(1);
  });

  it('render nút submit mang data-agent-confirm và style shadcn', () => {
    render(
      <form>
        <BookingSubmitControl />
      </form>,
    );

    const button = screen.getByRole('button', { name: 'Xác nhận đặt lịch' });
    expect(button.getAttribute('type')).toBe('submit');
    expect(button.getAttribute('data-agent-confirm')).toBe('Xác nhận đặt lịch');
    expect(button.className).toContain('inline-flex');
  });
});
