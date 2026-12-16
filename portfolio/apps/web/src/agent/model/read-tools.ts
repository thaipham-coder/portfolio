import type { Post } from '@thaipham-coder/blog';
import type { Slot } from '@thaipham-coder/scheduling';
import { availability } from '@/config/availability';
import type { Experience, Profile, Project } from '@/data/profile';

/**
 * What a read tool returns. The same object is both the fact source for the
 * next model turn and the props of the card rendered for it.
 */
export type ReadToolOutput =
  | {
      kind: 'profile';
      name: string;
      role: string;
      bio: string;
      location: string;
      education: string;
      quote: string;
    }
  | { kind: 'experience'; experiences: Experience[]; education: string }
  | { kind: 'projects'; items: Project[] }
  | { kind: 'blog'; items: Post[] }
  | { kind: 'availability'; date: string; slots: Slot[]; timezone: string; error?: string }
  | { kind: 'error'; message: string };

/** Everything a read tool needs; `fetchSlots` is injectable for tests. */
export type ReadToolDeps = {
  profile: Profile;
  posts: Post[];
  fetchSlots?: (date: string) => Promise<{ slots: Slot[]; error?: string }>;
};

/** Exact message shown when Cal.com availability cannot be loaded. */
export const SLOT_ERROR = 'Không tải được khung giờ trống. Vui lòng thử lại.';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Fetch one day's free slots from the site's own availability API. */
export async function fetchSlots(date: string): Promise<{ slots: Slot[]; error?: string }> {
  try {
    const response = await fetch(`/api/availability?date=${encodeURIComponent(date)}`);
    if (!response.ok) throw new Error(`Availability failed with ${response.status}`);
    const data = (await response.json()) as { slots?: Slot[] };
    return { slots: data.slots ?? [] };
  } catch {
    return { slots: [], error: SLOT_ERROR };
  }
}

function fail(message: string): ReadToolOutput {
  return { kind: 'error', message };
}

/** The input as a plain object, or null when the model sent another shape. */
function record(input: unknown): Record<string, unknown> | null {
  return typeof input === 'object' && input !== null && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : null;
}

/**
 * Runs one read tool by name. Pure apart from the injected availability
 * fetch: it reads the given profile/posts and never touches the page.
 */
export async function runReadTool(
  name: string,
  input: unknown,
  deps: ReadToolDeps,
): Promise<ReadToolOutput> {
  switch (name) {
    case 'get_profile': {
      const { name: person, role, bio, location, education, quote } = deps.profile;
      return { kind: 'profile', name: person, role, bio, location, education, quote };
    }
    case 'get_experience':
      return {
        kind: 'experience',
        experiences: deps.profile.experiences,
        education: deps.profile.education,
      };
    case 'get_projects': {
      const slugs = record(input)?.slugs;
      if (
        slugs !== undefined &&
        (!Array.isArray(slugs) || slugs.some((slug) => typeof slug !== 'string'))
      ) {
        return fail('Tham số slugs phải là mảng chuỗi.');
      }
      const wanted = slugs as string[] | undefined;
      return {
        kind: 'projects',
        items: deps.profile.projects.filter(
          (project) =>
            wanted === undefined || wanted.length === 0 || wanted.includes(project.slug),
        ),
      };
    }
    case 'search_blog': {
      const query = record(input)?.query;
      if (typeof query !== 'string') return fail('Thiếu từ khóa tìm blog.');
      const needle = query.toLowerCase();
      return {
        kind: 'blog',
        items: deps.posts.filter((post) =>
          [post.title, post.excerpt, ...post.tags].some((text) =>
            text.toLowerCase().includes(needle),
          ),
        ),
      };
    }
    case 'get_availability': {
      const raw = record(input)?.date;
      const date = typeof raw === 'string' && DATE_PATTERN.test(raw) ? raw : '';
      if (!date) {
        return {
          kind: 'availability',
          date: '',
          slots: [],
          timezone: availability.timezone,
          error: SLOT_ERROR,
        };
      }
      const result = await (deps.fetchSlots ?? fetchSlots)(date);
      return {
        kind: 'availability',
        date,
        slots: result.slots,
        timezone: availability.timezone,
        ...(result.error === undefined ? {} : { error: result.error }),
      };
    }
    default:
      return fail(`Công cụ không hợp lệ: ${name}`);
  }
}
