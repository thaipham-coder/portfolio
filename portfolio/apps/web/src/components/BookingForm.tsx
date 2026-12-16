"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Booking, Slot } from "@thaipham-coder/scheduling";
import { BookingSummary } from "@/components/presentational/booking-summary";
import { availability } from "@/config/availability";
import { formatDay } from "@/lib/format-day";
import { setMeetingUrl } from "@/lib/meeting-url";

const TIME_FORMAT = new Intl.DateTimeFormat("vi-VN", {
  timeZone: availability.timezone,
  hour: "2-digit",
  minute: "2-digit",
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Controlled draft of a booking, owned by the parent (see `BookingSection`). */
export interface BookingDraft {
  date: string;
  slotStart: string | null;
  name: string;
  email: string;
  notes: string;
}

export interface BookingFormProps {
  value: BookingDraft;
  onValueChange: (next: BookingDraft) => void;
  /** Slots for `value.date`; loaded and owned by the parent section. */
  slots?: Slot[];
  slotsLoading?: boolean;
  slotsError?: string | null;
  /** Re-fetches availability and clears the selected slot. */
  refresh?: () => void;
  /**
   * Replaces the default submit button, e.g. for an agent-driven wrapper.
   * `disabled` mirrors the default button so custom controls can reflect it.
   */
  renderSubmit?: (state: { disabled: boolean }) => ReactNode;
}

interface BookingResponse {
  booking: Booking;
  ics: string;
}

export function todayInTimeZone(): string {
  // en-CA formats as YYYY-MM-DD, the shape the booking API takes.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: availability.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatTime(iso: string): string {
  return TIME_FORMAT.format(new Date(iso));
}

export function BookingForm({
  value,
  onValueChange,
  slots = [],
  slotsLoading = false,
  slotsError = null,
  refresh = () => {},
  renderSubmit,
}: BookingFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingResponse | null>(null);

  const selected = value.slotStart
    ? (slots.find((slot) => slot.start === value.slotStart) ?? null)
    : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // `form.requestSubmit()` bypasses a disabled button, so guard re-entry here.
    if (submitting) return;

    if (!selected) {
      setSubmitError("Vui lòng chọn một khung giờ.");
      return;
    }

    // No native input enforces this any more: the agent can prefill anything.
    if (!EMAIL_PATTERN.test(value.email)) {
      setSubmitError("Invalid email.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setConfirmation(null);

    try {
      const response = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotStart: selected.start,
          slotEnd: selected.end,
          name: value.name,
          email: value.email,
          notes: value.notes,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as Partial<BookingResponse> & {
        error?: string;
      };

      if (response.status === 409) {
        setSubmitError("Slot vừa được đặt, vui lòng chọn giờ khác");
        refresh();
        return;
      }

      if (!response.ok || !data.booking || !data.ics) {
        setSubmitError(data.error ?? "Không thể đặt lịch. Vui lòng thử lại.");
        return;
      }

      setConfirmation({ booking: data.booking, ics: data.ics });
      setMeetingUrl(data.booking.meetingUrl ?? null);
      onValueChange({ ...value, name: "", email: "", notes: "" });
      refresh();
    } catch {
      setSubmitError("Không thể đặt lịch. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    const { booking, ics } = confirmation;

    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/10 p-6">
        <h2 className="text-lg font-semibold text-primary">Đã đặt lịch thành công</h2>
        <p className="mt-2 text-sm text-primary">
          {formatDay(booking.start.slice(0, 10))} · {formatTime(booking.start)} -{" "}
          {formatTime(booking.end)} ({availability.timezone})
        </p>
        {booking.meetingUrl ? (
          <p className="mt-2 text-sm">
            Link cuộc họp:{" "}
            <span className="font-medium text-primary">{booking.meetingUrl}</span>
          </p>
        ) : null}
        <p className="mt-4 text-sm font-medium text-foreground">File .ics</p>
        <pre className="mt-1 overflow-x-auto rounded-lg bg-muted px-4 py-3 text-xs text-foreground">
          <code>{ics}</code>
        </pre>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <BookingSummary
        date={value.date}
        slots={slots}
        timezone={availability.timezone}
        slotsLoading={slotsLoading}
        error={slotsError ?? undefined}
        selectedStart={value.slotStart ?? undefined}
        onSelectSlot={(start) => onValueChange({ ...value, slotStart: start })}
      />

      <section className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm font-medium text-foreground sm:col-span-2">
          Chọn ngày
          <input
            type="date"
            value={value.date}
            onChange={(event) =>
              onValueChange({ ...value, date: event.target.value, slotStart: null })
            }
            className="w-full max-w-xs rounded-lg border border-input px-3 py-2 text-sm text-foreground"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-foreground">
          Tên
          <input
            type="text"
            value={value.name}
            required
            onChange={(event) => onValueChange({ ...value, name: event.target.value })}
            className="rounded-lg border border-input px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-foreground">
          Email
          <input
            type="email"
            value={value.email}
            required
            onChange={(event) => onValueChange({ ...value, email: event.target.value })}
            className="rounded-lg border border-input px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-foreground sm:col-span-2">
          Ghi chú
          <textarea
            value={value.notes}
            rows={3}
            onChange={(event) => onValueChange({ ...value, notes: event.target.value })}
            className="rounded-lg border border-input px-3 py-2 text-sm"
          />
        </label>
      </section>

      {submitError ? (
        <p role="alert" className="text-sm text-destructive">
          {submitError}
        </p>
      ) : null}

      {renderSubmit ? <div>{renderSubmit({ disabled: !selected || submitting })}</div> : null}
    </form>
  );
}
