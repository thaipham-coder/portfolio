import { describe, expect, it } from 'vitest';

import { generateSlots } from '../src/slots';
import type { Availability } from '../src/types';

const base: Availability = {
  timezone: 'America/New_York',
  workdays: [0, 1, 2, 3, 4, 5, 6],
  startHour: 9,
  endHour: 17,
  slotMinutes: 60,
  bufferMinutes: 0,
};

function localHour(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));
}

describe('generateSlots', () => {
  it('generates local hours across DST', () => {
    const slots = generateSlots('2026-03-08', base, []);

    expect(slots).toHaveLength(8);
    expect(slots.map((slot) => localHour(slot.start, base.timezone))).toEqual([
      '09',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
    ]);
    expect(slots.every((slot) => slot.available)).toBe(true);
    // DST starts at 02:00 that day, so every working hour is EDT (UTC-4):
    // a fixed-offset implementation would emit 14:00Z for 09:00 instead of 13:00Z.
    expect(slots[0].start).toBe('2026-03-08T13:00:00.000Z');
    expect(slots[7].start).toBe('2026-03-08T20:00:00.000Z');
    expect(slots[0].end).toBe('2026-03-08T14:00:00.000Z');
    expect(slots[7].end).toBe('2026-03-08T21:00:00.000Z');
  });

  it('excludes slots overlapping busy', () => {
    const availability: Availability = { ...base, timezone: 'UTC' };
    const busy = [{ start: '2026-12-12T09:00:00Z', end: '2026-12-12T10:00:00Z' }];

    const slots = generateSlots('2026-12-12', availability, busy);

    expect(slots.find((slot) => slot.start === '2026-12-12T09:00:00.000Z')?.available).toBe(false);
    expect(slots.find((slot) => slot.start === '2026-12-12T10:00:00.000Z')?.available).toBe(true);
    expect(slots.filter((slot) => slot.available)).toHaveLength(7);
  });

  it('applies buffer', () => {
    const availability: Availability = { ...base, timezone: 'UTC', bufferMinutes: 15 };
    const busy = [{ start: '2026-12-12T09:00:00Z', end: '2026-12-12T10:00:00Z' }];

    const slots = generateSlots('2026-12-12', availability, busy);

    expect(slots.find((slot) => slot.start === '2026-12-12T10:00:00.000Z')?.available).toBe(false);
    expect(slots.find((slot) => slot.start === '2026-12-12T11:00:00.000Z')?.available).toBe(true);
  });

  it('rejects invalid range', () => {
    expect(() => generateSlots('2026-12-12', { ...base, endHour: base.startHour }, [])).toThrow(Error);
    expect(() => generateSlots('2026-12-12', { ...base, endHour: base.startHour - 1 }, [])).toThrow(Error);
    expect(() => generateSlots('2026-12-12', { ...base, slotMinutes: 0 }, [])).toThrow(Error);
  });
});
