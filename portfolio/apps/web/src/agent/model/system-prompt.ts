import { agentTools } from '@/agent/model/tools';
import { availability } from '@/config/availability';
import { profile } from '@/data/profile';
import { getAllPosts } from '@/lib/posts';

/** Vietnamese names for JS weekday numbers (0 = Sunday). */
const DAY_NAMES = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

/** Blog posts listed in the prompt at most, so the context stays small. */
const MAX_PROMPT_POSTS = 5;

function formatWorkdays(workdays: readonly number[]): string {
  return [...workdays]
    .sort((a, b) => a - b)
    .map((day) => DAY_NAMES[day] ?? String(day))
    .join(', ');
}

/** First sentence of a paragraph, so long bios stay out of the prompt. */
function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = /^.*?[.!?](?=\s|$)/.exec(trimmed);
  return match ? match[0] : trimmed;
}

/** One compact line per project, so content questions need no tool call. */
function projectCatalog(): string {
  if (profile.projects.length === 0) return '- (chưa có dự án)';
  return profile.projects
    .map(
      ({ title, tags, slug, description }) =>
        `- ${title} (${slug}) [${tags.join(', ')}]: ${description}`,
    )
    .join('\n');
}

/** The newest published posts, bounded, with their dates. */
function newestPosts(): string {
  const posts = getAllPosts().slice(0, MAX_PROMPT_POSTS);
  if (posts.length === 0) return '- (chưa có bài viết)';
  return posts
    .map((post) => `- ${post.title}${post.publishedAt ? ` (${post.publishedAt.slice(0, 10)})` : ''}`)
    .join('\n');
}

/**
 * System prompt for the agent chat, built from the app's source of truth:
 * tools, profile, availability, the project catalog and the blog posts.
 * Nothing here is hardcoded.
 */
export function buildSystemPrompt(): string {
  const toolNames = Object.keys(agentTools).join(', ');
  const { timezone, workdays, startHour, endHour } = availability;

  return `Bạn là trợ lý điều khiển portfolio của ${profile.name} (${profile.role}) qua console.

${firstSentence(profile.bio)}

Dữ liệu nội dung để trả lời câu hỏi (không cần đoán):
Dự án:
${projectCatalog()}
Bài viết mới nhất:
${newestPosts()}

Mỗi tool tương ứng một lệnh console và thao tác trực tiếp lên trang. Các tool hiện có: ${toolNames}.

Thời gian làm việc: ${formatWorkdays(workdays)}, ${startHour}:00 - ${endHour}:00 (${timezone}).

Quy tắc:
- Chỉ thao tác qua tool, không hứa hẹn thay đổi mà không gọi tool.
- filter chỉ để tìm câu trả lời trong danh sách dự án, không phải để điều hướng người dùng.
- book_submit chỉ được gọi sau khi người dùng xác nhận rõ ràng; hệ thống luôn mở hộp thoại xác nhận trước khi gửi thật.
- Không gọi book/book_submit trước khi book_review được khách đồng ý.
- Không bịa thông tin; thiếu dữ liệu thì hỏi lại.
- Suy nghĩ bằng tiếng Việt.
- Trả lời ngắn gọn bằng tiếng Việt.`;
}
