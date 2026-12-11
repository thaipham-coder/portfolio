/** Recurring availability window for one timezone. Workdays use JS weekday numbers (0 = Sunday). */
export interface Availability {
  timezone: string;
  workdays: number[];
  startHour: number;
  endHour: number;
  slotMinutes: number;
  bufferMinutes: number;
}

/** Absolute busy interval, ISO UTC (`...Z`). */
export interface BusyInterval {
  start: string;
  end: string;
}

/** A generated booking slot. `start`/`end` are ISO UTC (`...Z`). */
export interface Slot {
  start: string;
  end: string;
  available: boolean;
}
