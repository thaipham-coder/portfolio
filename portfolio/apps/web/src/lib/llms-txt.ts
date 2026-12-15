import type { Post } from '@thaipham-coder/blog';
import { availability } from '@/config/availability';
import type { Pipeline } from '@/data/pipelines';
import type { Profile } from '@/data/profile';
import { postBlockText } from '@/lib/post-blocks';

export interface LlmsTxtInput {
  profile: Profile;
  posts: Post[];
  pipelines: Pipeline[];
}

/**
 * Renders the whole portfolio as one Markdown document for agents at
 * `/llms.txt`. Everything comes from the input (or the static availability
 * config) — no environment variables and no contact details beyond what the
 * content already publishes.
 */
export function buildLlmsTxt({ profile, posts, pipelines }: LlmsTxtInput): string {
  const about = [
    '## Về tôi',
    profile.bio,
    `${profile.location} · ${profile.timezone}`,
    `Học vấn: ${profile.education}`,
    profile.quote,
  ];

  const experience = [
    '## Kinh nghiệm',
    ...profile.experiences.flatMap((item) => [
      `### ${item.company} — ${item.role} (${item.period})`,
      item.description,
    ]),
    `Học vấn: ${profile.education}`,
  ];

  const projects = [
    '## Dự án',
    ...profile.projects.flatMap((project) => [
      `### ${project.title}`,
      `Tags: ${project.tags.join(', ')}`,
      project.description,
      project.body,
    ]),
  ];

  const blog = [
    '## Blog',
    ...posts.flatMap((post) => [
      `### ${post.title} (${post.publishedAt ?? 'Chưa xuất bản'})`,
      post.excerpt,
      post.blocks
        .map(postBlockText)
        .filter((block): block is string => Boolean(block))
        .join('\n\n'),
    ]),
  ];

  const book = [
    '## Đặt lịch',
    `Mỗi ngày ${availability.startHour}:00–${availability.endHour}:00 (${availability.timezone}), khung ${availability.slotMinutes} phút. Đặt qua Cal.com trong website.`,
  ];

  const howItWorks = [
    '## Cách hoạt động',
    ...pipelines.flatMap((pipeline) => [
      `### ${pipeline.title}`,
      pipeline.diagram,
      pipeline.description,
      `${pipeline.linkLabel}: ${pipeline.href}`,
    ]),
  ];

  return [
    `# ${profile.name} — ${profile.role}`,
    '> Nội dung portfolio dạng một trang. Agent có thể điều hướng section bằng tool MCP `navigate_section`.',
    ...about,
    ...experience,
    ...projects,
    ...blog,
    ...book,
    ...howItWorks,
  ].join('\n\n');
}
