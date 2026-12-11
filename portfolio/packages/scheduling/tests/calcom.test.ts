import { afterEach, describe, expect, it, vi } from 'vitest';

import { createBooking } from '../src/calcom';
import type { BookingInput } from '../src/calcom';

const input: BookingInput = {
  slotStart: '2026-12-15T14:00:00.000Z',
  slotEnd: '2026-12-15T14:30:00.000Z',
  name: 'Jane Doe',
  email: 'jane@example.com',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('createBooking', () => {
  it('creates booking', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          status: 'success',
          data: {
            id: 'bk_123',
            uid: 'uid_123',
            start: '2026-12-15T14:00:00Z',
            end: '2026-12-15T14:30:00Z',
            attendees: [{ name: 'Jane Doe', email: 'jane@example.com', timeZone: 'UTC' }],
            eventType: { id: 8252731 },
            meetingUrl: 'https://cal.com/video/abc123',
          },
        },
        201,
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const booking = await createBooking({ ...input, notes: 'Intro call' }, 'cal_live_key', '8252731');

    expect(booking).toEqual({
      id: 'bk_123',
      start: '2026-12-15T14:00:00Z',
      end: '2026-12-15T14:30:00Z',
      attendeeEmail: 'jane@example.com',
      meetingUrl: 'https://cal.com/video/abc123',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.cal.com/v2/bookings');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer cal_live_key',
      'cal-api-version': '2026-06-12',
      'Content-Type': 'application/json',
    });

    const body = JSON.parse(init.body);
    expect(body).toMatchObject({
      eventTypeId: 8252731,
      start: input.slotStart,
      attendee: { name: 'Jane Doe', email: 'jane@example.com', language: 'en' },
      bookingFieldsResponses: { notes: 'Intro call' },
    });
    expect(body.attendee.timeZone).toBeTruthy();
    // Cal.com derives the end from the event type duration.
    expect(body.end).toBeUndefined();
  });

  it('reads the event type id from CALCOM_EVENT_TYPE_ID by default', async () => {
    vi.stubEnv('CALCOM_EVENT_TYPE_ID', '8252731');
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          status: 'success',
          data: {
            id: 'bk_123',
            uid: 'uid_123',
            start: '2026-12-15T14:00:00Z',
            end: '2026-12-15T14:30:00Z',
            attendees: [{ email: 'jane@example.com' }],
            eventType: { id: 8252731 },
          },
        },
        201,
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await createBooking(input, 'cal_live_key');

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.eventTypeId).toBe(8252731);
    expect(body.bookingFieldsResponses).toBeUndefined();
  });

  it('requires an event type id', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(createBooking(input, 'cal_live_key', '')).rejects.toThrow(/event type/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a 409 response to a conflict error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ error: { message: 'Slot is already booked' } }, 409)),
    );

    await expect(createBooking(input, 'cal_live_key', '8252731')).rejects.toMatchObject({
      status: 409,
      message: 'Slot is already booked',
    });
  });

  it('maps a 400 availability response to a conflict error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ error: { message: 'No availability for this time' } }, 400)),
    );

    await expect(createBooking(input, 'cal_live_key', '8252731')).rejects.toMatchObject({ status: 409 });
  });

  it('keeps other API errors as-is', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: { message: 'Unauthorized' } }, 401)));

    await expect(createBooking(input, 'bad_key', '8252731')).rejects.toMatchObject({
      status: 401,
      message: 'Unauthorized',
    });
  });
});
