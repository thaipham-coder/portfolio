import { tool } from 'ai';
import { z } from 'zod';

/**
 * Tools the model may call. They carry no `execute`: the server only relays
 * the call, and the console runs it on the client through `onToolCall`, then
 * reports the structured output back with `addToolOutput`.
 */
export const agentTools = {
  get_profile: tool({
    description: 'Lấy thông tin cá nhân của Thái: tên, vai trò, giới thiệu, nơi ở, học vấn, câu trích.',
    inputSchema: z.object({}),
  }),
  get_experience: tool({
    description: 'Lấy kinh nghiệm làm việc và học vấn của Thái.',
    inputSchema: z.object({}),
  }),
  get_projects: tool({
    description: 'Lấy các dự án Thái đã làm; có thể lọc theo slug.',
    inputSchema: z.object({
      slugs: z
        .array(z.string())
        .optional()
        .describe('Slug dự án cần lấy; bỏ trống hoặc để mảng rỗng [] là lấy tất cả'),
    }),
  }),
  search_blog: tool({
    description: 'Tìm bài viết trong blog của Thái theo từ khóa.',
    inputSchema: z.object({
      query: z.string().describe('Từ khóa cần tìm trong tiêu đề, mô tả ngắn hoặc tag'),
    }),
  }),
  get_availability: tool({
    description: 'Xem khung giờ trống để đặt lịch vào một ngày.',
    inputSchema: z.object({
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .describe('Ngày cần xem, dạng YYYY-MM-DD'),
    }),
  }),
};
