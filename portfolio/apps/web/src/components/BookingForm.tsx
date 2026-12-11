"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Booking, Slot } from "@hongthaidotdev/scheduling";
import { availability } from "@/config/availability";

const TIME_FORMAT = new Intl.DateTimeFormat("vi-VN", {
  timeZone: availability.timezone,
  hour: "2-digit",
  minute: "2-digit",
});

interface BookingResponse {
  booking: Booking;
  ics: string;
}

function todayInTimeZone(): string {
  // en-CA formats as YYYY-MM-DD, which is exactly what <input type="date"> wants.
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

export function BookingForm() {
  // The current date is read after mount: Next.js cannot prerender `new Date()`.
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingResponse | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setSlotsLoading(true);
    setSlotsError(null);
    setSelected(null);
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    const current = todayInTimeZone();
    startTransition(() => {
      setToday(current);
      setDate(current);
    });
  }, []);

  useEffect(() => {
    if (!date) {
      return;
    }

    let active = true;

    void (async () => {
      try {
        const response = await fetch(`/api/availability?date=${encodeURIComponent(date)}`);
        if (!response.ok) {
          throw new Error(`Availability failed with ${response.status}`);
        }

        const data = (await response.json()) as { slots: Slot[] };
        if (!active) return;
        setSlots(data.slots);
        setSlotsError(null);
      } catch {
        if (!active) return;
        setSlots([]);
        setSlotsError("Không tải được khung giờ trống. Vui lòng thử lại.");
      } finally {
        if (active) setSlotsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [date, refreshKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selected) {
      setSubmitError("Vui lòng chọn một khung giờ.");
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
          name,
          email,
          notes,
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
      setName("");
      setEmail("");
      setNotes("");
      refresh();
    } catch {
      setSubmitError("Không thể đặt lịch. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    const { booking, ics } = confirmation;
    const icsHref = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;

    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <h2 className="text-lg font-semibold text-emerald-900">Đã đặt lịch thành công</h2>
        <p className="mt-2 text-sm text-emerald-800">
          {formatDay(booking.start.slice(0, 10))} · {formatTime(booking.start)} - {formatTime(booking.end)} (
          {availability.timezone})
        </p>
        {booking.meetingUrl ? (
          <p className="mt-2 text-sm">
            <a
              href={booking.meetingUrl}
              className="font-medium text-emerald-700 underline"
              target="_blank"
              rel="noreferrer"
            >
              Link cuộc họp
            </a>
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href={icsHref}
            download="booking.ics"
            className="inline-flex items-center rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700"
          >
            Tải file .ics
          </a>
          <button
            type="button"
            onClick={() => setConfirmation(null)}
            className="inline-flex items-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
          >
            Đặt lịch khác
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-sm font-medium text-slate-900">
          Chọn ngày
          <input
            type="date"
            value={date}
            min={today || undefined}
            onChange={(event) => {
              setDate(event.target.value);
              refresh();
            }}
            className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </label>

        {slotsLoading ? <p className="text-sm text-slate-500">Đang tải khung giờ trống…</p> : null}
        {slotsError ? (
          <p role="alert" className="text-sm text-red-600">
            {slotsError}
          </p>
        ) : null}

        {!slotsLoading && !slotsError && slots.length > 0 ? (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-slate-900">
              Khung giờ trống ({availability.timezone})
            </span>
            <ul className="flex flex-wrap gap-2">
              {slots.map((slot) => {
                const isSelected = selected?.start === slot.start;

                return (
                  <li key={slot.start}>
                    <button
                      type="button"
                      disabled={!slot.available}
                      aria-pressed={isSelected}
                      onClick={() => setSelected(slot)}
                      className={[
                        "rounded-full border px-4 py-2 text-sm transition-colors",
                        isSelected
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-300 text-slate-900 hover:bg-slate-100",
                        slot.available ? "" : "cursor-not-allowed border-slate-200 text-slate-400 line-through",
                      ].join(" ")}
                    >
                      {formatTime(slot.start)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {!slotsLoading && !slotsError && slots.length === 0 ? (
          <p className="text-sm text-slate-500">Ngày này chưa có khung giờ trống.</p>
        ) : null}
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm font-medium text-slate-900">
          Tên
          <input
            type="text"
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-slate-900">
          Email
          <input
            type="email"
            value={email}
            required
            onChange={(event) => setEmail(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-slate-900 sm:col-span-2">
          Ghi chú
          <textarea
            value={notes}
            rows={3}
            onChange={(event) => setNotes(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
      </section>

      {submitError ? (
        <p role="alert" className="text-sm text-red-600">
          {submitError}
        </p>
      ) : null}

      <div>
        <button
          type="submit"
          disabled={!selected || submitting}
          className="inline-flex items-center rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {submitting ? "Đang đặt lịch…" : "Xác nhận đặt lịch"}
        </button>
      </div>
    </form>
  );
}
