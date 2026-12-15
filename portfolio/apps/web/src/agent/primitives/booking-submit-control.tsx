'use client';

import { buttonVariants } from '@thaipham-coder/ui/components/button';
import { definePrimitive } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';

export const CONFIRM = 'Xác nhận đặt lịch';

const STEP = {
  component: 'booking-submit',
  action: 'submit',
  confirm: CONFIRM,
} as const;

/** The guarded step, shaped like the bridge's `AgentStepView`. */
export interface SubmitStep {
  component?: string;
  action: string;
  confirm?: string;
}

export type SubmitAllow = (step: SubmitStep) => Promise<boolean>;

interface BookingSubmitOptions {
  /**
   * Test-only seam. In the app the bridge's `allow` (policy -> confirm dialog)
   * decides before the action runs; tests inject a decision to prove both
   * branches of the guardrail without a dialog.
   */
  allowOverride?: SubmitAllow;
}

/**
 * The booking form's submit button as an agent surface: a native submit
 * button that asks a person first through `data-agent-confirm`, and whose
 * `submit` action presses the form the way a person would
 * (`form.requestSubmit()`), so validation and `onSubmit` still run.
 */
const bookingSubmitPrimitive = definePrimitive({
  name: 'booking-submit',
  label: 'Gửi đặt lịch',
  options: { allowOverride: 'callback' },
  state: (options: BookingSubmitOptions) => ({ allowOverride: options.allowOverride }),
  sync: (options: BookingSubmitOptions) => ({ allowOverride: options.allowOverride }),
  api: (context) => ({
    submit: async () => {
      const { allowOverride } = context.store.get();
      if (allowOverride && !(await allowOverride(STEP))) return;

      const form = context.element('root')?.closest('form');
      if (!form) throw new Error('Nút gửi đặt lịch phải nằm trong form đặt lịch');
      form.requestSubmit();
    },
  }),
  slots: (slot) => ({
    root: slot({
      attrs: () => ({ type: 'submit', 'data-agent-confirm': CONFIRM }),
    }),
  }),
  agent: { actions: ['submit'] },
});

const parts = createParts(bookingSubmitPrimitive, { root: 'button' });

export interface BookingSubmitControlProps {
  /** Test-only: stands in for the bridge's decision on the guarded step. */
  allowOverride?: SubmitAllow;
  /** Mirrors the form's submit state so the button reflects it. */
  disabled?: boolean;
}

/**
 * Submit control of the booking form. It is the one node the ui-sdk owns
 * here - a native button, not a Base UI control - so its ARIA and events
 * don't collide with another owner.
 */
export function BookingSubmitControl({ allowOverride, disabled }: BookingSubmitControlProps) {
  return (
    <parts.Root
      data-agent-ref="booking-submit"
      allowOverride={allowOverride}
      disabled={disabled}
      className={buttonVariants()}
    >
      {CONFIRM}
    </parts.Root>
  );
}
