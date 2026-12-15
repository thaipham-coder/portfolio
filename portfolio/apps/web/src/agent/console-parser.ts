import type { AgentStep } from '@ui-sdk/core/agent';
import { SITE_NAV_REF, isExternalName, resolveSection } from '@/lib/navigation';
import { isSectionId, makeDetailKey } from '@/lib/sections';

/**
 * A line typed into the agent console, parsed but not run.
 *
 * `act` carries steps ready for the bridge's `act`, `query` carries the text
 * for `query`, and `error` is returned instead of throwing on bad input.
 */
export type ConsoleCommand =
  | { kind: 'act'; steps: AgentStep[] }
  | { kind: 'snapshot' }
  | { kind: 'query'; text: string }
  | { kind: 'help' }
  | { kind: 'clear' }
  | { kind: 'error'; message: string };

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
    case '/go':
      return parseGo(words);
    case '/open':
      return parseOpen(words);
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

function parseGo(words: string[]): ConsoleCommand {
  const [first, second, ...rest] = words;
  if (!first) {
    return fail('Thiếu đích. Cú pháp: /go about|experience|projects|blog|book|how-it-works|post <slug>|project <slug>');
  }
  if (rest.length > 0) return fail(`/go ${first} không nhận thêm tham số`);

  if (first === 'post' || first === 'project') {
    if (!second) return fail(`Thiếu slug. Cú pháp: /go ${first} <slug>`);
    const detail = makeDetailKey(first, second);
    if (detail === null) return fail(`Slug không hợp lệ: ${second}`);
    return act({
      ref: SITE_NAV_REF,
      action: 'navigate',
      args: [first === 'post' ? 'blog' : 'projects', detail],
    });
  }

  if (second !== undefined) return fail(`/go ${first} không nhận thêm tham số`);
  const section = resolveSection(first);
  if (section === null || !isSectionId(section)) return fail(`Đích không hợp lệ: ${first}`);
  return act({ ref: SITE_NAV_REF, action: 'navigate', args: [section] });
}

function parseOpen(words: string[]): ConsoleCommand {
  const [name, ...rest] = words;
  if (!name || rest.length > 0) {
    return fail('Cú pháp: /open github|notion|meeting');
  }
  // `meeting` parses even before a booking exists: the primitive decides
  // whether there is a URL to open.
  if (!isExternalName(name)) {
    return fail(`Liên kết ngoài không hợp lệ: ${name}`);
  }
  return act({ ref: SITE_NAV_REF, action: 'openExternal', args: [name] });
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
