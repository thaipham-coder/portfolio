import { generateSlots, type Slot } from "@hongthaidotdev/scheduling";
import { availability } from "@/config/availability";

const CALCOM_SLOTS_URL = "https://api.cal.com/v2/slots";
const CALCOM_API_VERSION = "2026-06-12";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MINUTE_MS = 60_000;

/** One free window returned by Cal.com (`format=range`). */
interface FreeRange {
  start: string;
  end: string;
}

/** Cal.com v2 slots payload: `{ data: { [date]: ranges } }`. */
interface CalcomSlotsPayload {
  data?: Record<string, Array<FreeRange | string>>;
}

function isValidDate(date: string): boolean {
  if (!DATE_PATTERN.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function nextDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + 1);
  return parsed.toISOString().slice(0, 10);
}

/**
 * Free ranges of one day, straight from Cal.com (the source of truth for
 * availability). `null` means Cal.com is not configured or unreachable, so
 * the caller should fall back to the locally generated grid.
 */
async function fetchCalcomFreeRanges(date: string): Promise<FreeRange[] | null> {
  const apiKey = process.env.CALCOM_API_KEY ?? "";
  const eventTypeId = process.env.CALCOM_EVENT_TYPE_ID ?? "";

  if (!apiKey || !eventTypeId) {
    return null;
  }

  const url = new URL(CALCOM_SLOTS_URL);
  url.searchParams.set("eventTypeId", eventTypeId);
  url.searchParams.set("start", date);
  url.searchParams.set("end", nextDate(date));
  url.searchParams.set("timeZone", availability.timezone);
  url.searchParams.set("format", "range");

  try {
    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "cal-api-version": CALCOM_API_VERSION,
      },
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as CalcomSlotsPayload;
    const day = payload.data?.[date] ?? [];

    return day.map((entry) =>
      typeof entry === "string"
        ? {
            start: entry,
            end: new Date(Date.parse(entry) + availability.slotMinutes * MINUTE_MS).toISOString(),
          }
        : entry,
    );
  } catch {
    return null;
  }
}

function isWithin(slot: Slot, range: FreeRange): boolean {
  return Date.parse(slot.start) >= Date.parse(range.start) && Date.parse(slot.end) <= Date.parse(range.end);
}

/**
 * `GET /api/availability?date=YYYY-MM-DD` -> `{ slots: Slot[] }`.
 *
 * The working-hours grid comes from `generateSlots`; when Cal.com answers,
 * a slot is only available if Cal.com reports it as free.
 */
export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date") ?? "";

  if (!isValidDate(date)) {
    return Response.json({ error: "Tham số date phải có dạng YYYY-MM-DD" }, { status: 400 });
  }

  const grid = generateSlots(date, availability, []);
  const freeRanges = await fetchCalcomFreeRanges(date);

  if (!freeRanges) {
    return Response.json({ slots: grid });
  }

  const slots = grid.map((slot) => ({
    ...slot,
    available: freeRanges.some((range) => isWithin(slot, range)),
  }));

  return Response.json({ slots });
}
