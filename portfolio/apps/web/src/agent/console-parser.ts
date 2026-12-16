import type { AgentStep } from '@ui-sdk/core/agent';

/**
 * A line typed into the agent console, parsed but not run.
 *
 * `act` carries steps ready for the bridge's `act`, `query` carries the text
 * for `query`, `bookReview` carries the booking details a person must confirm,
 * and `error` is returned instead of throwing on bad input.
 */
export type ConsoleCommand =
  | { kind: 'act'; steps: AgentStep[] }
  | { kind: 'snapshot' }
  | { kind: 'query'; text: string }
  | { kind: 'bookReview'; fields: BookingReviewFields }
  | { kind: 'help' }
  | { kind: 'clear' }
  | { kind: 'error'; message: string };

/** The booking details the review card shows before anything is submitted. */
export type BookingReviewFields = {
  date: string;
  time: string;
  name: string;
  email: string;
  notes?: string;
};

/** The primitive labels the agent bridge registers. */
const THEME_REF = 'Giao diện';
const PROJECT_FILTER_REF = 'Lọc dự án';
const BOOKING_REF = 'Đặt lịch';
const BOOKING_SUBMIT_REF = 'booking-submit';

const THEMES = new Set(['light', 'dark', 'system']);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

const BOOK_FIELDS = {
  name: 'setName',
  email: 'setEmail',
  notes: 'setNotes',
} as const;

function fail(message: string): ConsoleCommand {
  return { kind: 'error', message };
}

function act(step: AgentStep): ConsoleCommand {
  return { kind: 'act', steps: [step] };
}

/**
 * Everything after the first `words` whitespace-separated words, with the
 * inner spacing kept, so free text (a name, email or note) arrives as typed.
 */
function tail(input: string, words: number): string {
  let rest = input.trim();
  for (let index = 0; index < words; index += 1) {
    rest = rest.replace(/^\S+\s*/, '');
  }
  return rest.trim();
}

/**
 * Reads a `book_review` tool input into the fields the review card shows.
 * Missing or non-string values become empty strings; an empty note is left
 * out so the card does not render an empty row.
 */
export function bookingReviewFields(input: unknown): BookingReviewFields {
  const record =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const text = (key: string): string =>
    typeof record[key] === 'string' ? (record[key] as string) : '';

  const notes = text('notes');
  const fields = {
    date: text('date'),
    time: text('time'),
    name: text('name'),
    email: text('email'),
  };
  return notes ? { ...fields, notes } : fields;
}

/**
 * Parses one console line into a command. Pure: no DOM, no React, no state,
 * and bad input comes back as `{ kind: 'error' }` instead of a throw.
 */
export function parseConsoleCommand(input: string): ConsoleCommand {
  const trimmed = input.trim();
  if (!trimmed) return fail('Lệnh trống. Gõ /help để xem các lệnh.');

  const [head, ...words] = trimmed.split(/\s+/);

  switch (head) {
    case '/snapshot':
      return words.length === 0 ? { kind: 'snapshot' } : fail('/snapshot không nhận tham số');
    case '/help':
      return words.length === 0 ? { kind: 'help' } : fail('/help không nhận tham số');
    case '/clear':
      return words.length === 0 ? { kind: 'clear' } : fail('/clear không nhận tham số');
    case '/query':
      return { kind: 'query', text: tail(trimmed, 1) };
    case '/act':
      return parseAct(trimmed, words);
    default:
      return fail(`Lệnh không hợp lệ: ${head}. Gõ /help để xem các lệnh.`);
  }
}

function parseAct(input: string, words: string[]): ConsoleCommand {
  const target = words[0];

  switch (target) {
    case 'theme': {
      const value = tail(input, 2);
      if (!value) return fail('Thiếu giá trị giao diện. Cú pháp: /act theme light|dark|system');
      if (!THEMES.has(value)) {
        return fail(`Giao diện không hợp lệ: ${value}. Chọn light, dark hoặc system.`);
      }
      return act({ ref: THEME_REF, action: 'setValue', args: [value] });
    }
    case 'filter': {
      const value = tail(input, 2);
      if (!value) return fail('Thiếu giá trị lọc. Cú pháp: /act filter <tag>');
      return act({ ref: PROJECT_FILTER_REF, action: 'setValue', args: [value] });
    }
    case 'book':
      return parseBook(input, words[1]);
    default:
      return fail(target ? `Đối tượng không hợp lệ: ${target}` : 'Thiếu đối tượng sau /act');
  }
}

function parseBook(input: string, action: string | undefined): ConsoleCommand {
  if (!action) return fail('Thiếu hành động sau /act book');

  if (action === 'date' || action === 'time') {
    const value = tail(input, 3);
    const pattern = action === 'date' ? DATE_PATTERN : TIME_PATTERN;
    if (!pattern.test(value)) {
      const format = action === 'date' ? 'YYYY-MM-DD' : 'HH:mm';
      return fail(`${action === 'date' ? 'Ngày' : 'Giờ'} không hợp lệ: ${value || '(trống)'}. Định dạng ${format}.`);
    }
    return act({
      ref: BOOKING_REF,
      action: action === 'date' ? 'setDate' : 'setTime',
      args: [value],
    });
  }

  if (action === 'open' || action === 'close' || action === 'reset') {
    if (tail(input, 3)) return fail(`/act book ${action} không nhận tham số`);
    return act({ ref: BOOKING_REF, action });
  }

  if (action === 'submit') {
    if (tail(input, 3)) return fail('/act book submit không nhận tham số');
    return act({ ref: BOOKING_SUBMIT_REF, action: 'submit' });
  }

  if (action === 'name' || action === 'email' || action === 'notes') {
    const value = tail(input, 3);
    if (!value) return fail(`Thiếu nội dung cho ${action}. Cú pháp: /act book ${action} <text>`);
    return act({ ref: BOOKING_REF, action: BOOK_FIELDS[action], args: [value] });
  }

  return fail(`Hành động đặt lịch không hợp lệ: ${action}`);
}
