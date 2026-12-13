"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Booking, Slot } from "@thaipham-coder/scheduling";
import { availability } from "@/config/availability";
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

function formatDay(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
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
            <span className="font-medium text-primary">{booking.meetingUrl}</span>{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              /open meeting
            </code>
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
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <dt className="font-medium text-foreground">Ngày</dt>
          <dd className="text-muted-foreground">
            {value.date ? formatDay(value.date) : "Chưa chọn"}
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="font-medium text-foreground">Giờ</dt>
          <dd className="text-muted-foreground">
            {selected
              ? `${formatTime(selected.start)} - ${formatTime(selected.end)}`
              : "Chưa chọn"}
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="font-medium text-foreground">Tên</dt>
          <dd className="text-muted-foreground">{value.name || "Chưa nhập"}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="font-medium text-foreground">Email</dt>
          <dd className="text-muted-foreground">{value.email || "Chưa nhập"}</dd>
        </div>
        <div className="flex flex-col gap-1 sm:col-span-2">
          <dt className="font-medium text-foreground">Ghi chú</dt>
          <dd className="text-muted-foreground">{value.notes || "Không có"}</dd>
        </div>
      </dl>

      <section className="flex flex-col gap-4">
        <span className="text-sm font-medium text-foreground">
          Khung giờ trống ({availability.timezone})
        </span>

        {slotsLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải khung giờ trống…</p>
        ) : null}
        {slotsError ? (
          <p role="alert" className="text-sm text-destructive">
            {slotsError}
          </p>
        ) : null}

        {!slotsLoading && !slotsError && slots.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {slots.map((slot) => {
              const isSelected = value.slotStart === slot.start;

              return (
                <li
                  key={slot.start}
                  className={[
                    "rounded-full border px-4 py-2 text-sm",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input text-foreground",
                    slot.available ? "" : "border-border text-muted-foreground line-through",
                  ].join(" ")}
                >
                  {formatTime(slot.start)}
                </li>
              );
            })}
          </ul>
        ) : null}

        {!slotsLoading && !slotsError && slots.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ngày này chưa có khung giờ trống.</p>
        ) : null}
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
