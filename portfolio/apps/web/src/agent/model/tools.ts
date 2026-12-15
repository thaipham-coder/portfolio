import { tool } from 'ai';
import { z } from 'zod';
import { parseConsoleCommand, type ConsoleCommand } from '@/agent/console-parser';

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
    case 'go':
      return parseConsoleCommand(`/go ${field(input, 'destination')}`);
    case 'open':
      return parseConsoleCommand(`/open ${field(input, 'name')}`);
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
    default:
      return { kind: 'error', message: `Công cụ không hợp lệ: ${name}` };
  }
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
  go: tool({
    description:
      'Cuộn view Trang tới một section: about, experience, projects, blog, book, how-it-works; hoặc "post <slug>" / "project <slug>" để mở chi tiết.',
    inputSchema: z.object({
      destination: z.string().describe('Section hoặc "post <slug>" / "project <slug>"'),
    }),
  }),
  open: tool({
    description: 'Mở một liên kết ngoài ở tab mới.',
    inputSchema: z.object({
      name: z.enum(['github', 'notion', 'meeting']),
    }),
  }),
  theme: tool({
    description: 'Đổi giao diện của trang.',
    inputSchema: z.object({
      value: z.enum(['light', 'dark', 'system']),
    }),
  }),
  filter: tool({
    description: 'Lọc danh sách dự án theo tag.',
    inputSchema: z.object({
      tag: z.string().describe('Tag dự án cần lọc'),
    }),
  }),
  book: tool({
    description:
      'Điền hoặc điều khiển bản nháp đặt lịch: date (YYYY-MM-DD), time (HH:mm), name, email, notes, open, close, reset.',
    inputSchema: z.object({
      action: z.enum(BOOK_ACTIONS),
      value: z
        .string()
        .optional()
        .describe('Giá trị cho date, time, name, email hoặc notes; bỏ trống cho open, close, reset'),
    }),
  }),
  book_submit: tool({
    description:
      'Gửi đặt lịch. Chỉ gọi sau khi người dùng đã xác nhận thông tin đặt lịch; hệ thống sẽ hỏi xác nhận lần nữa trước khi gửi.',
    inputSchema: z.object({}),
  }),
};

export const SYSTEM_PROMPT = `Bạn là trợ lý điều khiển portfolio của Thái Phạm qua console.

Mỗi tool tương ứng một lệnh console và thao tác trực tiếp lên trang:
- snapshot: xem component và trạng thái hiện tại.
- query: tìm component theo từ khóa.
- go: cuộn tới section (about, experience, projects, blog, book, how-it-works) hoặc mở chi tiết bài/dự án (post <slug>, project <slug>).
- open: mở liên kết ngoài (github, notion, meeting).
- theme: đổi giao diện light, dark hoặc system.
- filter: lọc dự án theo tag.
- book: điền hoặc điều khiển bản nháp đặt lịch.
- book_submit: gửi đặt lịch.

Quy tắc:
- Chỉ thao tác qua tool, không hứa hẹn thay đổi mà không gọi tool.
- book_submit chỉ được gọi sau khi người dùng xác nhận rõ ràng; hệ thống luôn mở hộp thoại xác nhận trước khi gửi thật.
- Không bịa thông tin; thiếu dữ liệu thì hỏi lại.
- Trả lời ngắn gọn bằng tiếng Việt.`;
