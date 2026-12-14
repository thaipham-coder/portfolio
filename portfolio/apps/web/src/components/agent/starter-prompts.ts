/** Icon names the welcome maps to lucide icons; kept as data so the prompts stay UI-free. */
export type StarterPromptIcon = 'briefcase' | 'cpu' | 'folder' | 'hammer';

export type StarterPrompt = {
  label: string;
  icon: StarterPromptIcon;
};

/**
 * Opening questions for the agent console, grounded in the real profile:
 * work, projects, experience and the blog.
 */
export const STARTER_PROMPTS: readonly StarterPrompt[] = [
  { label: 'Bạn làm công việc gì?', icon: 'briefcase' },
  { label: 'Dự án nổi bật nhất?', icon: 'folder' },
  { label: 'Kinh nghiệm của bạn?', icon: 'hammer' },
  { label: 'Có bài blog nào mới?', icon: 'cpu' },
];
