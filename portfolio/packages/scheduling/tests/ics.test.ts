import { describe, expect, it } from 'vitest';

import type { Booking } from '../src/calcom';
import { toIcs } from '../src/ics';

const booking: Booking = {
  id: 'bk_123',
  start: '2026-12-15T14:00:00.000Z',
  end: '2026-12-15T14:30:00.000Z',
  attendeeEmail: 'jane@example.com',
  meetingUrl: 'https://cal.com/video/abc123',
};

describe('toIcs', () => {
  it('produces valid ics', () => {
    const ics = toIcs(booking);

    expect(ics).toContain('\r\n');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('END:VEVENT');
    expect(ics).toMatch(/DTSTAMP:\d{8}T\d{6}Z\r\n/);
    expect(ics).toMatch(/DTSTART:\d{8}T\d{6}Z\r\n/);
    expect(ics).toMatch(/DTEND:\d{8}T\d{6}Z\r\n/);
    expect(ics).toContain('DTSTART:20261215T140000Z');
    expect(ics).toContain('DTEND:20261215T143000Z');
    expect(ics).toContain('UID:bk_123');
    expect(ics).toContain('mailto:jane@example.com');
    expect(ics).toContain('SUMMARY:Portfolio chat');
  });

  it('escapes ; , and \\ in the summary', () => {
    const ics = toIcs(booking, 'Focus; Q&A, session\\1');

    expect(ics).toContain('SUMMARY:Focus\\; Q&A\\, session\\\\1');
  });

  it('uses CRLF line endings only', () => {
    const ics = toIcs(booking);

    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toContain('\n');
    expect(ics.replace(/\r\n/g, '')).not.toContain('\r');
  });

  it('rejects invalid dates', () => {
    expect(() => toIcs({ ...booking, start: 'not-a-date' })).toThrow(/invalid date/i);
  });
});
