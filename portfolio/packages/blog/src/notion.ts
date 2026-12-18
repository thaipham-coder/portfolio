import type { Post, PostStatus } from './types.js';

const NOTION_API_BASE = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';
const POST_STATUSES: readonly PostStatus[] = ['Idea', 'Draft', 'Published'];

export interface FetchPublishedPostsInput {
  token: string;
  databaseId: string;
  includeBlocks?: boolean;
}

interface NotionRichText {
  plain_text?: string;
}

interface NotionFile {
  file?: { url?: string };
  external?: { url?: string };
}

interface NotionBlockData {
  rich_text?: NotionRichText[];
}

interface NotionImageData extends NotionBlockData {
  file?: { url?: string };
  external?: { url?: string };
  caption?: NotionRichText[];
}

interface NotionBlock {
  type?: string;
  image?: NotionImageData;
  [blockType: string]: unknown;
}

interface NotionProperty {
  type?: string;
  title?: NotionRichText[];
  rich_text?: NotionRichText[];
  select?: { name?: string } | null;
  status?: { name?: string } | null;
  multi_select?: { name?: string }[];
  date?: { start?: string | null } | null;
  url?: string | null;
  files?: NotionFile[];
}

interface NotionPage {
  id?: string;
  properties?: Record<string, NotionProperty>;
}

interface NotionQueryResponse {
  results?: NotionPage[];
  has_more?: boolean;
  next_cursor?: string | null;
}

interface NotionBlocksResponse {
  results?: NotionBlock[];
  has_more?: boolean;
  next_cursor?: string | null;
}

function readProperty(page: NotionPage, name: string): NotionProperty | undefined {
  return page.properties?.[name];
}

function plainText(items: NotionRichText[] | undefined): string {
  return (items ?? []).map((item) => item.plain_text ?? '').join('');
}

function readStatus(page: NotionPage): string {
  const property = readProperty(page, 'Status');
  return property?.select?.name ?? property?.status?.name ?? '';
}

function toPostStatus(value: string): PostStatus | null {
  return POST_STATUSES.includes(value as PostStatus) ? (value as PostStatus) : null;
}

function readCover(page: NotionPage): string | null {
  const property = readProperty(page, 'Cover');
  if (!property) return null;

  if (property.type === 'url') {
    return property.url ?? null;
  }

  const file = property.files?.[0];
  return file?.file?.url ?? file?.external?.url ?? null;
}

function mapPageToPost(page: NotionPage): Post | null {
  const status = toPostStatus(readStatus(page));
  if (!status) return null;

  return {
    slug: plainText(readProperty(page, 'Slug')?.rich_text).trim(),
    title: plainText(readProperty(page, 'Title')?.title).trim(),
    status,
    tags: (readProperty(page, 'Tags')?.multi_select ?? []).flatMap((tag) =>
      tag.name ? [tag.name] : [],
    ),
    publishedAt: readProperty(page, 'PublishedAt')?.date?.start ?? null,
    excerpt: plainText(readProperty(page, 'Excerpt')?.rich_text).trim(),
    coverR2Url: readCover(page),
    blocks: [],
  };
}

function mapBlock(block: NotionBlock): Record<string, string> | null {
  if (!block.type) return null;

  if (block.type === 'image') {
    const image = block.image;
    const src = image?.file?.url ?? image?.external?.url;
    if (!src) return null;
    return { type: 'image', src, alt: plainText(image?.caption) };
  }

  const richText = (block[block.type] as NotionBlockData | undefined)?.rich_text;
  if (!richText) return null;
  return { type: block.type, text: plainText(richText) };
}

async function readPageBlocks(pageId: string, token: string): Promise<unknown[]> {
  const blocks: NotionBlock[] = [];
  let cursor: string | null = null;

  do {
    const params = new URLSearchParams({ page_size: '100' });
    if (cursor) params.set('start_cursor', cursor);

    const response = await fetch(
      `${NOTION_API_BASE}/blocks/${pageId}/children?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Notion-Version': NOTION_VERSION,
        },
      },
    );

    if (!response.ok) {
      throw new Error(
        `Notion blocks fetch failed (${response.status} ${response.statusText}) for page ${pageId}`,
      );
    }

    const data = (await response.json()) as NotionBlocksResponse;
    if (Array.isArray(data.results)) blocks.push(...data.results);

    cursor = data.has_more && data.next_cursor ? data.next_cursor : null;
  } while (cursor);

  return blocks.flatMap((block) => {
    const mapped = mapBlock(block);
    return mapped ? [mapped] : [];
  });
}

export async function fetchPublishedPosts({
  token,
  databaseId,
  includeBlocks = false,
}: FetchPublishedPostsInput): Promise<Post[]> {
  const results: NotionPage[] = [];
  let cursor: string | null = null;

  do {
    const body: { page_size: number; start_cursor?: string } = { page_size: 100 };
    if (cursor) body.start_cursor = cursor;

    const response = await fetch(`${NOTION_API_BASE}/databases/${databaseId}/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Notion-Version': NOTION_VERSION,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(
        `Notion query failed (${response.status} ${response.statusText}) for database ${databaseId}`,
      );
    }

    const data = (await response.json()) as NotionQueryResponse;
    if (Array.isArray(data.results)) results.push(...data.results);

    cursor = data.has_more && data.next_cursor ? data.next_cursor : null;
  } while (cursor);

  const published = results.flatMap((page) => {
    const post = mapPageToPost(page);
    return post && post.status === 'Published' ? [{ page, post }] : [];
  });

  if (!includeBlocks) return published.map(({ post }) => post);

  return Promise.all(
    published.map(async ({ page, post }) => {
      if (!page.id) return post;
      return { ...post, blocks: await readPageBlocks(page.id, token) };
    }),
  );
}
