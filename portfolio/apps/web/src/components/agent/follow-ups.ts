/**
 * Suggested next messages for the read tool a turn ran last. The map is the
 * whole vocabulary: an unknown tool contributes nothing, and the chips come
 * from the newest tool that has a mapping.
 */
const BY_TOOL = {
  get_profile: ['Dự án nổi bật nhất?', 'Kinh nghiệm của bạn?', 'Có bài blog nào mới?'],
  get_experience: ['Dự án nổi bật nhất?', 'Có bài blog nào mới?', 'Cách đặt lịch?'],
  get_projects: ['Kinh nghiệm của bạn?', 'Có bài blog nào mới?', 'Cách đặt lịch?'],
  search_blog: ['Dự án nổi bật nhất?', 'Kinh nghiệm của bạn?', 'Cách đặt lịch?'],
  get_availability: ['Xem lịch trống ngày mai?', 'Dự án nổi bật nhất?', 'Cách đặt lịch?'],
} as const;

type ToolName = keyof typeof BY_TOOL;

function isMapped(name: string): name is ToolName {
  return Object.hasOwn(BY_TOOL, name);
}

/** At most three unique follow-ups, from the last tool that has a mapping. */
export function followUpsFor(toolNames: readonly string[]): readonly string[] {
  const last = [...toolNames].reverse().find(isMapped);
  if (!last) return [];
  return [...new Set(BY_TOOL[last])].slice(0, 3);
}
