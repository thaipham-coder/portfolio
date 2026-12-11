import { BookingError, createBooking, toIcs } from "@thaipham-coder/scheduling";
import type { BookingInput } from "@thaipham-coder/scheduling";

interface BookRequestBody {
  slotStart?: unknown;
  slotEnd?: unknown;
  name?: unknown;
  email?: unknown;
  notes?: unknown;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function badRequest(error: string) {
  return Response.json({ error }, { status: 400 });
}

/**
 * `POST /api/book` -> `{ booking: Booking; ics: string }`.
 *
 * Validates the attendee fields, creates the booking on Cal.com and renders
 * the confirmed booking as an iCalendar document.
 */
export async function POST(request: Request) {
  let body: BookRequestBody;

  try {
    body = (await request.json()) as BookRequestBody;
  } catch {
    return badRequest("Body phải là JSON hợp lệ");
  }

  const slotStart = asTrimmedString(body.slotStart);
  const slotEnd = asTrimmedString(body.slotEnd);
  const name = asTrimmedString(body.name);
  const email = asTrimmedString(body.email);
  const notes = asTrimmedString(body.notes);

  if (!slotStart || Number.isNaN(Date.parse(slotStart))) {
    return badRequest("Thiếu hoặc sai slotStart");
  }

  if (!slotEnd || Number.isNaN(Date.parse(slotEnd)) || Date.parse(slotEnd) <= Date.parse(slotStart)) {
    return badRequest("Thiếu hoặc sai slotEnd");
  }

  if (!name) {
    return badRequest("Thiếu name");
  }

  if (!email || !EMAIL_PATTERN.test(email)) {
    return badRequest("Thiếu hoặc sai email");
  }

  const apiKey = process.env.CALCOM_API_KEY ?? "";
  if (!apiKey) {
    return Response.json({ error: "Dịch vụ đặt lịch chưa được cấu hình" }, { status: 503 });
  }

  const input: BookingInput = {
    slotStart,
    slotEnd,
    name,
    email,
    ...(notes ? { notes } : {}),
  };

  try {
    const booking = await createBooking(
      input,
      apiKey,
      process.env.CALCOM_EVENT_TYPE_ID ?? "",
    );

    return Response.json({ booking, ics: toIcs(booking) });
  } catch (error) {
    if (error instanceof BookingError) {
      if (error.status === 409) {
        return Response.json(
          { error: "Slot vừa được đặt, vui lòng chọn giờ khác" },
          { status: 409 },
        );
      }

      return Response.json({ error: error.message }, { status: error.status });
    }

    return Response.json({ error: "Không thể tạo booking" }, { status: 500 });
  }
}
