import { tool } from 'ai';
import { z } from 'zod';
import { bookingReviewFields, parseConsoleCommand, type ConsoleCommand } from '@/agent/console-parser';
import { profile, type Project } from '@/data/profile';

/** Booking draft actions `book` may drive; `book_submit` owns the submit step. */
const BOOK_ACTIONS = ['date', 'time', 'open', 'close', 'reset', 'name', 'email', 'notes'] as const;

function field(input: unknown, key: string): string {
  if (typeof input !== 'object' || input === null) return '';
  const value = (input as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : '';
}

/**
 * Maps one model tool call to the console command a person would have typed.
 *
 * The console parser is the single source of truth for validation, so a
 * well-formed tool call and a typed command produce the exact same command
 * (and the same errors); an unknown tool is the only case handled here.
 */
export function toConsoleCommand(name: string, input: unknown): ConsoleCommand {
  switch (name) {
    case 'snapshot':
      return parseConsoleCommand('/snapshot');
    case 'query':
      return parseConsoleCommand(`/query ${field(input, 'text')}`);
    case 'theme':
      return parseConsoleCommand(`/act theme ${field(input, 'value')}`);
    case 'filter':
      return parseConsoleCommand(`/act filter ${field(input, 'tag')}`);
    case 'book': {
      const action = field(input, 'action');
      const value = field(input, 'value');
      return parseConsoleCommand(`/act book ${action}${value ? ` ${value}` : ''}`);
    }
    case 'book_submit':
      return parseConsoleCommand('/act book submit');
    case 'book_review':
      return { kind: 'bookReview', fields: bookingReviewFields(input) };
    default:
      return { kind: 'error', message: `Công cụ không hợp lệ: ${name}` };
  }
}

/** One project as the model reads it back from a `filter` run. */
export type ProjectSummary = { title: string; tags: string[]; slug: string };

/**
 * Projects matching a `filter` call, computed from the profile catalog when
 * the tool runs. The model reads these to answer content questions; the
 * filter itself only narrows what the page shows.
 */
export function matchingProjects(
  input: unknown,
  projects: readonly Project[] = profile.projects,
): ProjectSummary[] {
  const tag = field(input, 'tag');
  const matched = tag === 'all' ? projects : projects.filter((project) => project.tags.includes(tag));
  return matched.map(({ title, tags, slug }) => ({ title, tags, slug }));
}

/**
 * Tools the model may call. They carry no `execute`: the server only relays
 * the call, and the console runs it on the client through `onToolCall`, so
 * `book_submit` still goes through the page's confirmation dialog.
 */
export const agentTools = {
  snapshot: tool({
    description: 'Xem các component đang có trên trang và trạng thái hiện tại của chúng.',
    inputSchema: z.object({}),
  }),
  query: tool({
    description: 'Tìm component trên trang theo từ khóa.',
    inputSchema: z.object({
      text: z.string().describe('Từ khóa cần tìm'),
    }),
  }),
  theme: tool({
    description: 'Đổi giao diện của trang.',
    inputSchema: z.object({
      value: z.enum(['light', 'dark', 'system']),
    }),
  }),
  filter: tool({
    description:
      'Lọc dự án theo tag để tìm câu trả lời cho câu hỏi về nội dung portfolio; không phải công cụ điều hướng. Kết quả kèm danh sách dự án khớp (title, tags, slug).',
    inputSchema: z.object({
      tag: z.string().describe('Tag dự án cần lọc'),
    }),
  }),
  book: tool({
    description:
      'Điền hoặc điều khiển bản nháp đặt lịch: date (YYYY-MM-DD), time (HH:mm), name, email, notes, open, close, reset. Chỉ dùng sau khi khách đã đồng ý thông tin qua book_review.',
    inputSchema: z.object({
      action: z.enum(BOOK_ACTIONS),
      value: z
        .string()
        .optional()
        .describe('Giá trị cho date, time, name, email hoặc notes; bỏ trống cho open, close, reset'),
    }),
  }),
  book_review: tool({
    description:
      'Xem lại thông tin đặt lịch với khách trước khi đặt: ngày, giờ, tên, email, ghi chú. Gọi khi đã hỏi đủ thông tin; khách sẽ bấm Đồng ý hoặc Chỉnh sửa.',
    inputSchema: z.object({
      date: z.string().describe('Ngày hẹn, định dạng YYYY-MM-DD'),
      time: z.string().describe('Giờ hẹn, định dạng HH:mm'),
      name: z.string().describe('Tên khách'),
      email: z.string().describe('Email liên hệ'),
      notes: z.string().optional().describe('Ghi chú thêm của khách'),
    }),
  }),
  book_submit: tool({
    description:
      'Gửi đặt lịch. Chỉ gọi sau khi khách đã đồng ý thông tin qua book_review; hệ thống sẽ hỏi xác nhận lần nữa trước khi gửi.',
    inputSchema: z.object({}),
  }),
};
