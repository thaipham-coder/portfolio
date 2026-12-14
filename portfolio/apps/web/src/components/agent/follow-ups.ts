/**
 * Suggested next messages for the tools a turn already ran. The map is the
 * whole vocabulary: an unknown tool contributes nothing, and repeated tools
 * collapse into one suggestion each.
 */
const BY_TOOL: Record<string, readonly string[]> = {
  go: ['Xem blog của bạn', 'Mở trang đặt lịch'],
  filter: ['Bỏ lọc dự án', 'Xem dự án khác'],
  theme: ['Đổi lại giao diện sáng'],
  book: ['Chọn giờ khác', 'Xem lịch trống hôm nay'],
  book_submit: ['Kiểm tra lịch đã đặt'],
  snapshot: ['Có gì trên trang này?'],
  query: ['Tìm thêm component'],
  open: ['Mở GitHub của bạn'],
};

/** At most three unique follow-ups, in the order their tools ran. */
export function followUpsFor(toolNames: readonly string[]): readonly string[] {
  return [...new Set(toolNames.flatMap((name) => BY_TOOL[name] ?? []))].slice(0, 3);
}
