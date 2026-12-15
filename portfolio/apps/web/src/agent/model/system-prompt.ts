import { agentTools } from '@/agent/model/tools';
import { availability } from '@/config/availability';
import { profile } from '@/data/profile';
import { SECTIONS } from '@/lib/sections';

/** Vietnamese names for JS weekday numbers (0 = Sunday). */
const DAY_NAMES = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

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

/**
 * System prompt for the agent chat, built from the app's source of truth:
 * sections, tools, profile and availability. Nothing here is hardcoded.
 */
export function buildSystemPrompt(): string {
  const sectionIds = SECTIONS.map((section) => section.id).join(', ');
  const toolNames = Object.keys(agentTools).join(', ');
  const { timezone, workdays, startHour, endHour } = availability;

  return `Bạn là trợ lý điều khiển portfolio của ${profile.name} (${profile.role}) qua console.

${firstSentence(profile.bio)}

Mỗi tool tương ứng một lệnh console và thao tác trực tiếp lên trang. Các tool hiện có: ${toolNames}.
Các section có thể điều hướng: ${sectionIds}.

Thời gian làm việc: ${formatWorkdays(workdays)}, ${startHour}:00 - ${endHour}:00 (${timezone}).

Quy tắc:
- Chỉ thao tác qua tool, không hứa hẹn thay đổi mà không gọi tool.
- book_submit chỉ được gọi sau khi người dùng xác nhận rõ ràng; hệ thống luôn mở hộp thoại xác nhận trước khi gửi thật.
- Không bịa thông tin; thiếu dữ liệu thì hỏi lại.
- Trả lời ngắn gọn bằng tiếng Việt.`;
}
