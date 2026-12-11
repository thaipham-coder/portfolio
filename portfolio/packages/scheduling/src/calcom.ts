const CALCOM_BOOKINGS_URL = 'https://api.cal.com/v2/bookings';
const CALCOM_API_VERSION = '2026-06-12';

/** Everything needed to request a Cal.com booking for one slot. */
export interface BookingInput {
  /** Slot start, ISO UTC (`...Z`). Cal.com derives the end from the event type duration. */
  slotStart: string;
  /** Slot end, ISO UTC (`...Z`); kept for the caller's slot representation, not sent to Cal.com. */
  slotEnd: string;
  name: string;
  email: string;
  notes?: string;
}

/** A confirmed Cal.com booking, normalized for the app. */
export interface Booking {
  id: string;
  start: string;
  end: string;
  attendeeEmail: string;
  meetingUrl: string | null;
}

/** Error raised for a failed Cal.com booking, carrying the HTTP status (conflicts are mapped to 409). */
export class BookingError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'BookingError';
    this.status = status;
  }
}

interface BookingPayload {
  id?: string | number;
  start?: string;
  end?: string;
  meetingUrl?: string | null;
  attendees?: Array<{ email?: string }>;
}

interface ErrorPayload {
  error?: string | { message?: string };
  message?: string;
}

function parseJson(text: string): unknown {
  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function extractErrorMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') {
    return undefined;
  }

  const body = payload as ErrorPayload;
  if (typeof body.error === 'string') {
    return body.error;
  }
  if (body.error && typeof body.error === 'object') {
    return body.error.message;
  }
  return body.message;
}

/** Cal.com v2 returns the booking under `data`; `booking` is tolerated for older payloads. */
function extractBooking(payload: unknown): BookingPayload | undefined {
  if (!payload || typeof payload !== 'object') {
    return undefined;
  }

  const body = payload as { data?: BookingPayload; booking?: BookingPayload };
  return body.data ?? body.booking;
}

/**
 * Create a booking on Cal.com.
 *
 * `eventTypeId` defaults to `CALCOM_EVENT_TYPE_ID`; callers that already know the event type
 * (for example a route handler reading its own config) pass it explicitly.
 */
export async function createBooking(
  input: BookingInput,
  apiKey: string,
  eventTypeId: string = process.env.CALCOM_EVENT_TYPE_ID ?? '',
): Promise<Booking> {
  const eventType = Number(eventTypeId);
  if (!eventTypeId.trim() || !Number.isInteger(eventType) || eventType <= 0) {
    throw new Error('A Cal.com event type id is required: pass eventTypeId or set CALCOM_EVENT_TYPE_ID');
  }

  const requestBody: Record<string, unknown> = {
    eventTypeId: eventType,
    start: input.slotStart,
    attendee: {
      name: input.name,
      email: input.email,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: 'en',
    },
  };

  // Cal.com has no free-text `notes` field: custom booking fields carry it instead.
  if (input.notes) {
    requestBody.bookingFieldsResponses = { notes: input.notes };
  }

  const response = await fetch(CALCOM_BOOKINGS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'cal-api-version': CALCOM_API_VERSION,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  const payload = parseJson(await response.text());

  if (!response.ok) {
    const message = extractErrorMessage(payload) ?? `Cal.com booking failed with status ${response.status}`;
    const isConflict =
      response.status === 409 || (response.status === 400 && /conflict|availability/i.test(message));
    throw new BookingError(message, isConflict ? 409 : response.status);
  }

  const booking = extractBooking(payload);
  if (!booking?.id || !booking.start || !booking.end) {
    throw new BookingError('Cal.com returned an unexpected booking payload', 502);
  }

  return {
    id: String(booking.id),
    start: booking.start,
    end: booking.end,
    attendeeEmail: booking.attendees?.[0]?.email ?? input.email,
    meetingUrl: booking.meetingUrl ?? null,
  };
}
