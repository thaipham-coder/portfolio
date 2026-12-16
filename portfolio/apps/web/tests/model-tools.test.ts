import type { Post } from '@thaipham-coder/blog';
import type { Slot } from '@thaipham-coder/scheduling';
import { describe, expect, it } from 'vitest';
import { runReadTool } from '@/agent/model/read-tools';
import { agentTools } from '@/agent/model/tools';
import { availability } from '@/config/availability';
import { profile as realProfile, type Profile } from '@/data/profile';

const posts: Post[] = [
  {
    slug: 'hello-world',
    title: 'Hello world',
    status: 'Published',
    tags: ['Xin chào'],
    publishedAt: '2026-11-01',
    excerpt: 'Bài đầu tiên',
    coverR2Url: null,
    blocks: [],
  },
  {
    slug: 'seo-notes',
    title: 'Ghi chú SEO',
    status: 'Published',
    tags: ['seo'],
    publishedAt: '2026-11-02',
    excerpt: 'Tối ưu tốc độ tải trang',
    coverR2Url: null,
    blocks: [],
  },
];

// Fixture projects so the plan's illustrative slug `alpha` exists exactly.
const profile: Profile = {
  ...realProfile,
  projects: [
    {
      slug: 'alpha',
      title: 'Alpha',
      description: 'Dự án alpha',
      tags: ['AI'],
      body: 'Nội dung alpha',
    },
    {
      slug: 'beta',
      title: 'Beta',
      description: 'Dự án beta',
      tags: ['SEO'],
      body: 'Nội dung beta',
    },
  ],
};

const deps = { profile, posts };
const slot: Slot = {
  start: '2026-12-17T12:00:00.000Z',
  end: '2026-12-17T12:30:00.000Z',
  available: true,
};

describe('agentTools', () => {
  it('declares exactly 5 read tools, no control tools', () => {
    expect(Object.keys(agentTools)).toEqual([
      'get_profile',
      'get_experience',
      'get_projects',
      'search_blog',
      'get_availability',
    ]);
  });

  it('has no server-side execute', () => {
    expect(
      Object.values(agentTools).every(
        (tool) => (tool as { execute?: unknown }).execute === undefined,
      ),
    ).toBe(true);
  });

  it('get_availability requires a YYYY-MM-DD date', () => {
    // `inputSchema` is a FlexibleSchema union; the zod member has `safeParse`.
    const schema = agentTools.get_availability.inputSchema as unknown as {
      safeParse(input: unknown): { success: boolean };
    };
    const parsed = schema.safeParse({ date: '15-12-2026' });
    expect(parsed.success).toBe(false);
    expect(schema.safeParse({ date: '2026-12-17' }).success).toBe(true);
  });
});

describe('runReadTool', () => {
  it('returns an object for both the model and the card', async () => {
    const out = await runReadTool('get_projects', { slugs: ['alpha'] }, deps);
    expect(out).toMatchObject({ kind: 'projects', items: [{ slug: 'alpha' }] });
  });

  it('get_profile returns the text fields of the profile', async () => {
    const out = await runReadTool('get_profile', {}, deps);
    expect(out).toEqual({
      kind: 'profile',
      name: profile.name,
      role: profile.role,
      bio: profile.bio,
      location: profile.location,
      education: profile.education,
      quote: profile.quote,
    });
  });

  it('get_experience returns experiences and education', async () => {
    const out = await runReadTool('get_experience', {}, deps);
    expect(out).toEqual({
      kind: 'experience',
      experiences: profile.experiences,
      education: profile.education,
    });
  });

  it('get_projects without slugs returns all projects and drops unknown slugs', async () => {
    expect(await runReadTool('get_projects', {}, deps)).toEqual({
      kind: 'projects',
      items: profile.projects,
    });
    expect(await runReadTool('get_projects', { slugs: ['beta', 'nope'] }, deps)).toEqual({
      kind: 'projects',
      items: [profile.projects[1]],
    });
  });

  it('get_projects with an empty slug list returns all projects', async () => {
    expect(await runReadTool('get_projects', { slugs: [] }, deps)).toEqual({
      kind: 'projects',
      items: profile.projects,
    });
  });

  it('search_blog matches lowercase substrings over title, excerpt and tags', async () => {
    expect(await runReadTool('search_blog', { query: 'HELLO' }, deps)).toEqual({
      kind: 'blog',
      items: [posts[0]],
    });
    expect(await runReadTool('search_blog', { query: 'tốc độ' }, deps)).toEqual({
      kind: 'blog',
      items: [posts[1]],
    });
    expect(await runReadTool('search_blog', { query: 'seo' }, deps)).toEqual({
      kind: 'blog',
      items: [posts[1]],
    });
    expect(await runReadTool('search_blog', { query: 'không có gì' }, deps)).toEqual({
      kind: 'blog',
      items: [],
    });
  });

  it('get_availability returns slots with the configured timezone', async () => {
    const out = await runReadTool('get_availability', { date: '2026-12-17' }, {
      ...deps,
      fetchSlots: async () => ({ slots: [slot] }),
    });
    expect(out).toEqual({
      kind: 'availability',
      date: '2026-12-17',
      slots: [slot],
      timezone: availability.timezone,
    });
  });

  it('get_availability returns the exact error string on Cal.com failure', async () => {
    const out = await runReadTool('get_availability', { date: '2026-12-17' }, {
      profile,
      posts,
      fetchSlots: async () => ({ slots: [], error: 'Không tải được khung giờ trống. Vui lòng thử lại.' }),
    });
    expect(out).toEqual({
      kind: 'availability',
      date: '2026-12-17',
      slots: [],
      timezone: availability.timezone,
      error: 'Không tải được khung giờ trống. Vui lòng thử lại.',
    });
  });

  it('get_availability rejects a missing or invalid date without fetching', async () => {
    let called = false;
    const fetchSlots = async () => {
      called = true;
      return { slots: [] };
    };
    for (const input of [{}, { date: '15-12-2026' }]) {
      expect(await runReadTool('get_availability', input, { ...deps, fetchSlots })).toEqual({
        kind: 'availability',
        date: '',
        slots: [],
        timezone: availability.timezone,
        error: 'Không tải được khung giờ trống. Vui lòng thử lại.',
      });
    }
    expect(called).toBe(false);
  });

  it('returns an error object for an unknown tool or malformed input', async () => {
    expect(await runReadTool('nope', {}, deps)).toMatchObject({ kind: 'error' });
    expect(await runReadTool('search_blog', {}, deps)).toMatchObject({ kind: 'error' });
    expect(await runReadTool('get_projects', { slugs: 'alpha' }, deps)).toMatchObject({
      kind: 'error',
    });
  });
});
