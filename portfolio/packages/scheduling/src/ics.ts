import type { Booking } from './calcom.js';

const CRLF = '\r\n';
const MAX_LINE_LENGTH = 75;

/** Escape an iCalendar TEXT value (RFC 5545 §3.3.11). */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/** Format an ISO instant as a UTC iCalendar date-time (`YYYYMMDDTHHMMSSZ`). */
function formatUtcDate(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date: ${iso}`);
  }

  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

/** Fold long content lines at 75 characters, as RFC 5545 §3.1 requires. */
function foldLine(line: string): string {
  if (line.length <= MAX_LINE_LENGTH) {
    return line;
  }

  const chunks: string[] = [line.slice(0, MAX_LINE_LENGTH)];
  let rest = line.slice(MAX_LINE_LENGTH);

  while (rest.length > 0) {
    chunks.push(rest.slice(0, MAX_LINE_LENGTH - 1));
    rest = rest.slice(MAX_LINE_LENGTH - 1);
  }

  return chunks.join(`${CRLF} `);
}

/** Render a booking as a single-event iCalendar document with CRLF line endings. */
export function toIcs(booking: Booking, summary = 'Portfolio chat'): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//hongthaidotdev//scheduling//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${escapeText(booking.id)}@hongthaidotdev`,
    `DTSTAMP:${formatUtcDate(new Date().toISOString())}`,
    `DTSTART:${formatUtcDate(booking.start)}`,
    `DTEND:${formatUtcDate(booking.end)}`,
    `SUMMARY:${escapeText(summary)}`,
    `ATTENDEE;ROLE=REQ-PARTICIPANT:mailto:${booking.attendeeEmail}`,
    'DESCRIPTION:Portfolio chat booking',
  ];

  if (booking.meetingUrl) {
    lines.push(`URL:${booking.meetingUrl}`);
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');

  return `${lines.map(foldLine).join(CRLF)}${CRLF}`;
}
