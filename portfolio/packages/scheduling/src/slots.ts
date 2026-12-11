import type { Availability, BusyInterval, Slot } from './types.js';

const MINUTE_MS = 60_000;

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const values: Record<string, number> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      values[part.type] = Number(part.value);
    }
  }

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

/** Offset of `timeZone` at `date` in ms: local wall-clock time interpreted as UTC minus the real instant. */
function getOffsetMs(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - date.getTime();
}

/** Convert a wall-clock time on `date` (YYYY-MM-DD) in `timeZone` to the matching UTC instant. */
function zonedTimeToUtc(date: string, minutesOfDay: number, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const hour = Math.floor(minutesOfDay / 60);
  const minute = minutesOfDay % 60;

  const utcGuess = Date.UTC(year, month - 1, day, hour, minute);
  const firstOffset = getOffsetMs(new Date(utcGuess), timeZone);
  let timestamp = utcGuess - firstOffset;

  // The initial guess may land on the other side of a DST transition; re-check once.
  const secondOffset = getOffsetMs(new Date(timestamp), timeZone);
  if (secondOffset !== firstOffset) {
    timestamp = utcGuess - secondOffset;
  }

  return new Date(timestamp);
}

/** Weekday of a calendar date, 0 = Sunday. Independent of timezone. */
function weekdayOf(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function overlaps(slotStart: number, slotEnd: number, busyStart: number, busyEnd: number): boolean {
  return slotStart < busyEnd && slotEnd > busyStart;
}

/**
 * Generate the bookable slots of one local day.
 *
 * Local wall-clock working hours are converted to UTC via `Intl.DateTimeFormat`, so DST
 * transitions do not shift the working hours. A slot is unavailable when it overlaps a busy
 * interval, with `bufferMinutes` appended after each busy interval.
 */
export function generateSlots(date: string, availability: Availability, busy: BusyInterval[]): Slot[] {
  const { timezone, workdays, startHour, endHour, slotMinutes, bufferMinutes } = availability;

  if (endHour <= startHour) {
    throw new Error(`endHour (${endHour}) must be greater than startHour (${startHour})`);
  }

  if (slotMinutes <= 0) {
    throw new Error(`slotMinutes (${slotMinutes}) must be a positive number`);
  }

  if (!workdays.includes(weekdayOf(date))) {
    return [];
  }

  const busyRanges = busy.map((interval) => ({
    start: Date.parse(interval.start),
    end: Date.parse(interval.end) + bufferMinutes * MINUTE_MS,
  }));

  const slots: Slot[] = [];
  const dayStartMinutes = startHour * 60;
  const dayEndMinutes = endHour * 60;

  for (let minutes = dayStartMinutes; minutes + slotMinutes <= dayEndMinutes; minutes += slotMinutes) {
    const start = zonedTimeToUtc(date, minutes, timezone);
    const end = new Date(start.getTime() + slotMinutes * MINUTE_MS);
    const available = busyRanges.every((range) => !overlaps(start.getTime(), end.getTime(), range.start, range.end));

    slots.push({ start: start.toISOString(), end: end.toISOString(), available });
  }

  return slots;
}
