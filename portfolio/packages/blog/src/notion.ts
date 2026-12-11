import type { Post, PostStatus } from './types.js';

const NOTION_API_BASE = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';
const POST_STATUSES: readonly PostStatus[] = ['Idea', 'Draft', 'Published'];

export interface FetchPublishedPostsInput {
  token: string;
  databaseId: string;
}

interface NotionRichText {
  plain_text?: string;
}

interface NotionFile {
  file?: { url?: string };
  external?: { url?: string };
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

export async function fetchPublishedPosts({
  token,
  databaseId,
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

  return results
    .map(mapPageToPost)
    .filter((post): post is Post => post !== null && post.status === 'Published');
}
