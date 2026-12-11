import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createBooking } = vi.hoisted(() => ({ createBooking: vi.fn() }));

vi.mock("@thaipham-coder/scheduling", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@thaipham-coder/scheduling")>();
  return { ...actual, createBooking };
});

import { BookingError } from "@thaipham-coder/scheduling";
import { GET } from "@/app/api/availability/route";
import { POST } from "@/app/api/book/route";

/** A Monday, inside the 19:00-23:00 Asia/Ho_Chi_Minh working window. */
const DATE = "2026-12-14";
const NEXT_DATE = "2026-12-15";

function availabilityRequest(date?: string) {
  const url = new URL("http://localhost/api/availability");
  if (date) url.searchParams.set("date", date);
  return new Request(url);
}

function bookRequest(body: unknown) {
  return new Request("http://localhost/api/book", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function calcomSlotsResponse(date: string, ranges: Array<{ start: string; end: string }>) {
  return new Response(JSON.stringify({ status: "success", data: { [date]: ranges } }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

const validBooking = {
  slotStart: "2026-12-14T12:00:00.000Z",
  slotEnd: "2026-12-14T12:30:00.000Z",
  name: "Nguyễn Văn A",
  email: "a@example.com",
};

beforeEach(() => {
  vi.stubEnv("CALCOM_API_KEY", "cal_test_key");
  vi.stubEnv("CALCOM_EVENT_TYPE_ID", "8252731");
  createBooking.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("GET /api/availability", () => {
  it("returns 400 when date is missing", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(availabilityRequest());

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 400 when date is not a real calendar date", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(availabilityRequest("2026-02-31"));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("marks slots outside the Cal.com free range as unavailable (busy)", async () => {
    // Cal.com is the source of truth: only 19:00-20:00 local is free, so the
    // rest of the working window is busy and its slots must be unavailable.
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        calcomSlotsResponse(DATE, [
          { start: `${DATE}T19:00:00+07:00`, end: `${DATE}T20:00:00+07:00` },
        ]),
      );
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(availabilityRequest(DATE));
    const body = (await response.json()) as { slots: Array<{ start: string; end: string; available: boolean }> };

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const slotsUrl = new URL(url);
    expect(`${slotsUrl.origin}${slotsUrl.pathname}`).toBe("https://api.cal.com/v2/slots");
    expect(slotsUrl.searchParams.get("eventTypeId")).toBe("8252731");
    expect(slotsUrl.searchParams.get("start")).toBe(DATE);
    expect(slotsUrl.searchParams.get("end")).toBe(NEXT_DATE);
    expect(slotsUrl.searchParams.get("timeZone")).toBe("Asia/Ho_Chi_Minh");
    expect(slotsUrl.searchParams.get("format")).toBe("range");
    expect(init.headers).toMatchObject({
      Authorization: "Bearer cal_test_key",
      "cal-api-version": "2026-06-12",
    });

    // 19:00-23:00 in 30 minute slots.
    expect(body.slots).toHaveLength(8);

    const slotAt = (start: string) => body.slots.find((slot) => slot.start === start);
    expect(slotAt("2026-12-14T12:00:00.000Z")).toMatchObject({ available: true }); // 19:00 local
    expect(slotAt("2026-12-14T12:30:00.000Z")).toMatchObject({ available: true }); // 19:30 local
    expect(slotAt("2026-12-14T13:00:00.000Z")).toMatchObject({ available: false }); // 20:00 local
    expect(slotAt("2026-12-14T15:30:00.000Z")).toMatchObject({ available: false }); // 22:30 local
  });

  it("falls back to generateSlots when Cal.com is not configured", async () => {
    vi.stubEnv("CALCOM_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(availabilityRequest(DATE));
    const body = (await response.json()) as { slots: Array<{ available: boolean }> };

    expect(response.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(body.slots).toHaveLength(8);
    expect(body.slots.every((slot) => slot.available)).toBe(true);
  });
});

describe("POST /api/book", () => {
  it("returns 400 when email is missing", async () => {
    const response = await POST(
      bookRequest({ slotStart: validBooking.slotStart, slotEnd: validBooking.slotEnd, name: validBooking.name }),
    );

    expect(response.status).toBe(400);
    expect(createBooking).not.toHaveBeenCalled();
  });

  it("returns 409 when createBooking reports a conflict", async () => {
    createBooking.mockRejectedValue(new BookingError("Slot is already booked", 409));

    const response = await POST(bookRequest(validBooking));
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(409);
    expect(body.error).toBe("Slot vừa được đặt, vui lòng chọn giờ khác");
  });

  it("creates the booking and returns the .ics payload", async () => {
    const booking = {
      id: "bk_123",
      start: "2026-12-14T12:00:00Z",
      end: "2026-12-14T12:30:00Z",
      attendeeEmail: "a@example.com",
      meetingUrl: "https://cal.com/video/abc123",
    };
    createBooking.mockResolvedValue(booking);

    const response = await POST(bookRequest({ ...validBooking, notes: "Chào anh" }));
    const body = (await response.json()) as { booking: unknown; ics: string };

    expect(response.status).toBe(200);
    expect(body.booking).toEqual(booking);
    expect(body.ics).toContain("BEGIN:VCALENDAR");
    expect(createBooking).toHaveBeenCalledWith(
      {
        slotStart: validBooking.slotStart,
        slotEnd: validBooking.slotEnd,
        name: validBooking.name,
        email: validBooking.email,
        notes: "Chào anh",
      },
      "cal_test_key",
      "8252731",
    );
  });
});
