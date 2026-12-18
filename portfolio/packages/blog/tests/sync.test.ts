import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchPublishedPosts } from '../src/notion';
import { sanitizeSlug, serializePosts, writePosts } from '../src/sync';
import type { Post } from '../src/types';

const NOTION_QUERY_URL = 'https://api.notion.com/v1/databases/db-123/query';
const NOTION_BLOCKS_URL = 'https://api.notion.com/v1/blocks/page-published/children';

interface PageFixture {
  id: string;
  title: string;
  slug: string;
  status: string;
  tags: string[];
  publishedAt: string | null;
  excerpt: string;
  cover: string | null;
}

function richText(value: string) {
  return {
    type: 'rich_text',
    rich_text: [{ type: 'text', plain_text: value, text: { content: value } }],
  };
}

function titleProperty(value: string) {
  return {
    type: 'title',
    title: [{ type: 'text', plain_text: value, text: { content: value } }],
  };
}

function pageFixture(fixture: PageFixture) {
  return {
    object: 'page',
    id: fixture.id,
    properties: {
      Title: titleProperty(fixture.title),
      Slug: richText(fixture.slug),
      Status: { type: 'select', select: { name: fixture.status } },
      Tags: {
        type: 'multi_select',
        multi_select: fixture.tags.map((name) => ({ name })),
      },
      PublishedAt: {
        type: 'date',
        date: fixture.publishedAt ? { start: fixture.publishedAt } : null,
      },
      Excerpt: richText(fixture.excerpt),
      Cover: { type: 'url', url: fixture.cover },
    },
  };
}

function notionBlocks() {
  return [
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ type: 'text', plain_text: 'Chào mừng bạn đến với blog' }] },
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: { rich_text: [{ type: 'text', plain_text: 'Đây là bài đầu tiên.' }] },
    },
    {
      object: 'block',
      type: 'image',
      image: {
        type: 'file',
        file: { url: 'https://images.unsplash.com/photo-1' },
        caption: [{ type: 'text', plain_text: 'Minh hoạ' }],
      },
    },
  ];
}

function mockNotionFetch(pages: unknown[]) {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;

      if (url === NOTION_QUERY_URL) {
        return new Response(
          JSON.stringify({ object: 'list', results: pages, has_more: false, next_cursor: null }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (url.startsWith(NOTION_BLOCKS_URL)) {
        return new Response(
          JSON.stringify({
            object: 'list',
            results: notionBlocks(),
            has_more: false,
            next_cursor: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      throw new Error(`Unexpected fetch: ${url}`);
    },
  );

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function makePost(overrides: Partial<Post> = {}): Post {
  return {
    slug: 'hello-world',
    title: 'Hello World',
    status: 'Published',
    tags: ['typescript'],
    publishedAt: '2026-01-02T00:00:00.000Z',
    excerpt: 'A first post',
    coverR2Url: 'https://cdn.example.com/hello-world.png',
    blocks: [],
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchPublishedPosts', () => {
  it('keeps only Published pages and maps every Post field', async () => {
    mockNotionFetch([
      pageFixture({
        id: 'page-published',
        title: 'Hello World',
        slug: 'hello-world',
        status: 'Published',
        tags: ['typescript', 'notion'],
        publishedAt: '2026-01-02T00:00:00.000Z',
        excerpt: 'First post',
        cover: 'https://cdn.example.com/hello-world.png',
      }),
      pageFixture({
        id: 'page-draft',
        title: 'Draft post',
        slug: 'draft-post',
        status: 'Draft',
        tags: [],
        publishedAt: null,
        excerpt: '',
        cover: null,
      }),
      pageFixture({
        id: 'page-idea',
        title: 'Idea post',
        slug: 'idea-post',
        status: 'Idea',
        tags: [],
        publishedAt: null,
        excerpt: '',
        cover: null,
      }),
    ]);

    const posts = await fetchPublishedPosts({ token: 'secret-token', databaseId: 'db-123' });

    expect(posts).toHaveLength(1);
    expect(posts.map((post) => post.slug)).toEqual(['hello-world']);
    expect(posts[0]).toEqual({
      slug: 'hello-world',
      title: 'Hello World',
      status: 'Published',
      tags: ['typescript', 'notion'],
      publishedAt: '2026-01-02T00:00:00.000Z',
      excerpt: 'First post',
      coverR2Url: 'https://cdn.example.com/hello-world.png',
      blocks: [],
    });
  });

  it('drops pages whose status is not a known PostStatus', async () => {
    mockNotionFetch([
      pageFixture({
        id: 'page-archived',
        title: 'Archived post',
        slug: 'archived-post',
        status: 'Archived',
        tags: [],
        publishedAt: null,
        excerpt: '',
        cover: null,
      }),
    ]);

    const posts = await fetchPublishedPosts({ token: 'secret-token', databaseId: 'db-123' });

    expect(posts).toEqual([]);
  });

  it('sends the Notion token, API version and database id to the query endpoint', async () => {
    const fetchMock = mockNotionFetch([]);

    await fetchPublishedPosts({ token: 'secret-token', databaseId: 'db-123' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(NOTION_QUERY_URL);
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer secret-token',
      'Notion-Version': '2022-06-28',
    });
  });

  it('follows has_more/next_cursor and keeps Published posts from every page', async () => {
    const responses = [
      {
        object: 'list',
        results: [
          pageFixture({
            id: 'page-a',
            title: 'Page A',
            slug: 'page-a',
            status: 'Published',
            tags: [],
            publishedAt: null,
            excerpt: '',
            cover: null,
          }),
        ],
        has_more: true,
        next_cursor: 'cursor-2',
      },
      {
        object: 'list',
        results: [
          pageFixture({
            id: 'page-b',
            title: 'Draft B',
            slug: 'draft-b',
            status: 'Draft',
            tags: [],
            publishedAt: null,
            excerpt: '',
            cover: null,
          }),
          pageFixture({
            id: 'page-c',
            title: 'Page C',
            slug: 'page-c',
            status: 'Published',
            tags: [],
            publishedAt: null,
            excerpt: '',
            cover: null,
          }),
        ],
        has_more: false,
        next_cursor: null,
      },
    ];

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.href
              : input.url;
        if (url !== NOTION_QUERY_URL) throw new Error(`Unexpected fetch: ${url}`);

        const response = responses.shift();
        if (!response) throw new Error('Unexpected extra fetch');

        return new Response(JSON.stringify(response), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      },
    );
    vi.stubGlobal('fetch', fetchMock);

    const posts = await fetchPublishedPosts({ token: 'secret-token', databaseId: 'db-123' });

    expect(posts.map((post) => post.slug)).toEqual(['page-a', 'page-c']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(secondBody.start_cursor).toBe('cursor-2');
  });

  it('includeBlocks maps Notion rich_text and image blocks to Post blocks', async () => {
    mockNotionFetch([
      pageFixture({
        id: 'page-published',
        title: 'Hello World',
        slug: 'hello-world',
        status: 'Published',
        tags: [],
        publishedAt: null,
        excerpt: '',
        cover: null,
      }),
    ]);

    const posts = await fetchPublishedPosts({
      token: 'secret-token',
      databaseId: 'db-123',
      includeBlocks: true,
    });

    expect(posts[0].blocks).toEqual([
      { type: 'heading_2', text: 'Chào mừng bạn đến với blog' },
      { type: 'paragraph', text: 'Đây là bài đầu tiên.' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1', alt: 'Minh hoạ' },
    ]);
  });
});

describe('serializePosts', () => {
  it('serializePosts writes the posts.json shape from spec §11.3', () => {
    const json = serializePosts([makePost({ blocks: [{ type: 'paragraph', text: 'body' }] })]);

    expect(json.endsWith('\n')).toBe(true);
    expect(JSON.parse(json)[0]).toMatchObject({
      slug: 'hello-world',
      blocks: [{ type: 'paragraph', text: 'body' }],
    });
  });
});

describe('sanitizeSlug', () => {
  it('blocks path traversal before a file is written', () => {
    expect(sanitizeSlug('../../etc/passwd')).toBe('etc-passwd');
  });

  it('normalizes spaces, punctuation and case', () => {
    expect(sanitizeSlug('Hello World!')).toBe('hello-world');
  });

  it('collapses repeated separators and trims them', () => {
    expect(sanitizeSlug('--Hello__  World--')).toBe('hello-world');
  });
});

describe('writePosts', () => {
  it('writes one JSON file per post inside outDir using sanitized file names', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'blog-sync-'));

    try {
      const posts = [
        makePost({ slug: 'hello-world' }),
        makePost({ slug: '../../etc/passwd', title: 'Traversal' }),
      ];

      const written = await writePosts(posts, outDir);

      expect(written).toEqual([
        join(outDir, 'hello-world.json'),
        join(outDir, 'etc-passwd.json'),
      ]);

      for (const file of written) {
        const relativePath = relative(outDir, file);
        expect(relativePath.startsWith('..')).toBe(false);
      }

      const saved = JSON.parse(await readFile(join(outDir, 'hello-world.json'), 'utf8'));
      expect(saved.slug).toBe('hello-world');
      expect(saved.status).toBe('Published');

      const traversal = JSON.parse(await readFile(join(outDir, 'etc-passwd.json'), 'utf8'));
      expect(traversal.title).toBe('Traversal');
      expect(traversal.slug).toBe('etc-passwd');
    } finally {
      await rm(outDir, { recursive: true, force: true });
    }
  });

  it('refuses to write a post whose slug sanitizes to nothing', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'blog-sync-'));

    try {
      await expect(writePosts([makePost({ slug: '../..' })], outDir)).rejects.toThrow(
        /empty slug/i,
      );
    } finally {
      await rm(outDir, { recursive: true, force: true });
    }
  });
});
