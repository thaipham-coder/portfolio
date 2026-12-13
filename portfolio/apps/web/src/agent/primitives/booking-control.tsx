'use client';

import type { ReactNode } from 'react';
import type { Slot } from '@thaipham-coder/scheduling';
import { createChange, definePrimitive, type ChangeDetails } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';
import type { BookingDraft } from '@/components/BookingForm';
import { availability } from '@/config/availability';
import { resolveSlot } from '@/lib/resolve-slot';

const EMPTY_DRAFT: BookingDraft = {
  date: '',
  slotStart: null,
  name: '',
  email: '',
  notes: '',
};

interface BookingOptions {
  value?: BookingDraft;
  slots?: Slot[];
  onValueChange?: (value: BookingDraft, details: ChangeDetails<'set'>) => void;
  onOpen?: () => void;
  onReset?: () => void;
}

/**
 * The booking surface of the agent bridge: controlled draft and loaded slots,
 * no pointer or key handling. The form inside owns interaction and ARIA; this
 * primitive registers the draft, the slots and the actions an agent may take.
 *
 * `open` asks the parent to navigate and scroll to the form, `close` drops the
 * highlight, and `setTime` resolves `HH:mm` against the loaded slots.
 */
const bookingPrimitive = definePrimitive({
  name: 'booking',
  label: 'Đặt lịch',
  options: {
    value: 'value',
    slots: 'value',
    onValueChange: 'callback',
    onOpen: 'callback',
    onReset: 'callback',
  },
  state: (options: BookingOptions) => ({
    value: options.value ?? EMPTY_DRAFT,
    slots: options.slots ?? [],
    highlighted: false,
  }),
  sync: (options: BookingOptions) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.slots === undefined ? {} : { slots: options.slots }),
  }),
  api: (context) => {
    const change = createChange(context);

    const update = (patch: Partial<BookingDraft>) => {
      const current = context.store.get().value;
      change('value', { ...current, ...patch }, { reason: 'set' });
    };

    return {
      open: () => {
        context.options().onOpen?.();
        change('highlighted', true, { reason: 'open' });
      },
      close: () => change('highlighted', false, { reason: 'close' }),
      setDate: (date: string) => update({ date, slotStart: null }),
      setTime: (hhmm: string) => {
        const { slots } = context.store.get();
        const slot = resolveSlot(slots, hhmm, availability.timezone);
        update({ slotStart: slot.start });
      },
      setName: (name: string) => update({ name }),
      setEmail: (email: string) => update({ email }),
      setNotes: (notes: string) => update({ notes }),
      reset: () => context.options().onReset?.(),
    };
  },
  slots: (slot) => ({
    root: slot({
      role: 'group',
      state: (state) => ({ highlighted: state.highlighted }),
    }),
  }),
  agent: {
    actions: ['open', 'close', 'setDate', 'setTime', 'setName', 'setEmail', 'setNotes', 'reset'],
  },
});

const parts = createParts(bookingPrimitive, { root: 'div' });

export interface BookingAgentControlProps {
  value: BookingDraft;
  slots: Slot[];
  onValueChange?: (value: BookingDraft, details: ChangeDetails<'set'>) => void;
  /** Navigates to the booking form and scrolls it into view. */
  onOpen?: () => void;
  /** Clears a finished booking so the form can be used again. */
  onReset?: () => void;
  children: ReactNode;
}

/**
 * Wraps the booking form so the agent bridge can read and prefill the draft.
 * The root is a neutral labelled group; the form keeps owning the inputs.
 */
export function BookingAgentControl({
  value,
  slots,
  onValueChange,
  onOpen,
  onReset,
  children,
}: BookingAgentControlProps) {
  return (
    <parts.Root
      aria-label="Đặt lịch"
      data-agent-ref="Đặt lịch"
      data-agent-anchor="booking"
      value={value}
      slots={slots}
      onValueChange={onValueChange}
      onOpen={onOpen}
      onReset={onReset}
      className={(state) =>
        state.highlighted ? 'rounded-2xl ring-2 ring-primary ring-offset-2' : undefined
      }
    >
      {children}
    </parts.Root>
  );
}
