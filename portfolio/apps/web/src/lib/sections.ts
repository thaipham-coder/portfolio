export interface SectionEntry {
  id: string;
  label: string;
}

export const SECTIONS = [
  { id: 'about', label: 'Về tôi' },
  { id: 'experience', label: 'Kinh nghiệm' },
  { id: 'projects', label: 'Dự án' },
  { id: 'blog', label: 'Blog' },
  { id: 'book', label: 'Đặt lịch' },
  { id: 'how-it-works', label: 'Cách hoạt động' },
] as const satisfies readonly SectionEntry[];

export type SectionId = (typeof SECTIONS)[number]['id'];

const SECTION_IDS: ReadonlySet<string> = new Set(SECTIONS.map((section) => section.id));

export function isSectionId(value: string): value is SectionId {
  return SECTION_IDS.has(value);
}

export type DetailKey = `post:${string}` | `project:${string}`;

const SLUG = /^[a-z0-9-]+$/;
const DETAIL_KEY = /^(post|project):([a-z0-9-]+)$/;

export function makeDetailKey(kind: 'post' | 'project', slug: string): DetailKey | null {
  return SLUG.test(slug) ? (`${kind}:${slug}` as DetailKey) : null;
}

export function parseDetailKey(value: string | undefined | null): DetailKey | null {
  if (typeof value !== 'string') return null;
  const match = DETAIL_KEY.exec(value);
  return match ? (`${match[1]}:${match[2]}` as DetailKey) : null;
}
