"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Slot } from "@thaipham-coder/scheduling";
import { BookingAgentControl } from "@/agent/primitives/booking-control";
import { BookingSubmitControl } from "@/agent/primitives/booking-submit-control";
import { BookingForm, todayInTimeZone } from "@/components/BookingForm";
import type { BookingDraft } from "@/components/BookingForm";
import { setMeetingUrl } from "@/lib/meeting-url";

const EMPTY_DRAFT: BookingDraft = {
  date: "",
  slotStart: null,
  name: "",
  email: "",
  notes: "",
};

export function BookingSection() {
  const router = useRouter();
  const [draft, setDraft] = useState<BookingDraft>(EMPTY_DRAFT);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formKey, setFormKey] = useState(0);

  const refresh = useCallback(() => {
    setDraft((current) => ({ ...current, slotStart: null }));
    setRefreshKey((key) => key + 1);
  }, []);

  // Clearing the date means no day is selected: drop the previous day's slots
  // right away instead of leaving them stale until the next fetch.
  const updateDraft = useCallback((next: BookingDraft) => {
    if (!next.date) {
      setSlots([]);
      setSlotsError(null);
      setSlotsLoading(false);
    }
    setDraft(next);
  }, []);

  const openBooking = useCallback(() => {
    router.push("/book");
    document
      .querySelector('[data-agent-anchor="booking"]')
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [router]);

  // Clears the finished booking: the draft, the loaded slots and the meeting
  // link go back to empty, and the remounted form drops its confirmation.
  const resetBooking = useCallback(() => {
    setDraft(EMPTY_DRAFT);
    setSlots([]);
    setMeetingUrl(null);
    setFormKey((key) => key + 1);
  }, []);

  // The current date is read after mount: Next.js cannot prerender `new Date()`.
  useEffect(() => {
    const today = todayInTimeZone();
    startTransition(() => {
      setDraft((current) => (current.date ? current : { ...current, date: today }));
    });
  }, []);

  useEffect(() => {
    if (!draft.date) {
      return;
    }

    let active = true;

    void (async () => {
      setSlotsLoading(true);
      setSlotsError(null);

      try {
        const response = await fetch(`/api/availability?date=${encodeURIComponent(draft.date)}`);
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
  }, [draft.date, refreshKey]);

  return (
    <BookingAgentControl
      value={draft}
      slots={slots}
      onValueChange={updateDraft}
      onOpen={openBooking}
      onReset={resetBooking}
    >
      <BookingForm
        key={formKey}
        value={draft}
        onValueChange={updateDraft}
        slots={slots}
        slotsLoading={slotsLoading}
        slotsError={slotsError}
        refresh={refresh}
        renderSubmit={({ disabled }) => (
          <span className="sr-only">
            <BookingSubmitControl disabled={disabled} />
          </span>
        )}
      />
    </BookingAgentControl>
  );
}
