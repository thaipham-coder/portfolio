import type { Slot } from "@thaipham-coder/scheduling";

const TIME_FORMATS = new Map<string, Intl.DateTimeFormat>();

function timeFormat(timezone: string): Intl.DateTimeFormat {
  let format = TIME_FORMATS.get(timezone);

  if (!format) {
    format = new Intl.DateTimeFormat("vi-VN", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
    });
    TIME_FORMATS.set(timezone, format);
  }

  return format;
}

/** The slot's start as the `HH:mm` a person sees in `timezone`. */
function slotTime(slot: Slot, timezone: string): string {
  return timeFormat(timezone).format(new Date(slot.start));
}

/**
 * Finds the slot whose displayed start time is `hhmm` in `timezone`.
 *
 * This is the single source of truth for matching an agent's `setTime` to a
 * loaded slot: it throws a clear Vietnamese error when the slots haven't
 * loaded, when no slot shows that time, or when the matching slot is taken.
 */
export function resolveSlot(slots: Slot[], hhmm: string, timezone: string): Slot {
  if (slots.length === 0) {
    throw new Error("Khung giờ chưa tải xong, thử lại sau");
  }

  const match = slots.find((slot) => slotTime(slot, timezone) === hhmm);

  if (!match) {
    const available = slots
      .filter((slot) => slot.available)
      .map((slot) => slotTime(slot, timezone))
      .join(", ");

    throw new Error(
      `Không có khung giờ ${hhmm}. Các giờ còn trống: ${available || "không có"}`,
    );
  }

  if (!match.available) {
    throw new Error(`Khung giờ ${hhmm} không còn trống`);
  }

  return match;
}
