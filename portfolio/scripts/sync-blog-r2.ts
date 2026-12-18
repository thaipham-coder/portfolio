#!/usr/bin/env node
/**
 * Orchestrator for the blog content pipeline: fetches Published posts (with
 * their blocks) from Notion, mirrors every image to the R2 bucket behind
 * https://cdn.phamhongthai.cv, then publishes the single `blog/posts.json`
 * index.
 *
 * Usage:
 *   node scripts/sync-blog-r2.ts
 *
 * Required environment variables:
 *   NOTION_TOKEN, NOTION_DATABASE_ID,
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
 */
import { realpathSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { S3Client } from '@aws-sdk/client-s3';

import { fetchPublishedPosts } from '../packages/blog/src/notion.ts';
import { serializePosts } from '../packages/blog/src/sync.ts';
import type { Post } from '../packages/blog/src/types.ts';
import {
  blogCacheControl,
  buildBlogIndexKey,
  buildR2Key,
  createR2Client,
  readR2Env,
  uploadObject,
} from './upload-r2.ts';

const CDN_BASE = 'https://cdn.phamhongthai.cv';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_EXTENSIONS = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp']);

export type UploadImage = (url: string, slug: string, filename: string) => Promise<string>;

export interface SyncBlogDeps {
  fetchPosts: (includeBlocks: boolean) => Promise<Post[]>;
  uploadImage: UploadImage;
  uploadIndex: (
    key: string,
    body: string,
    contentType: string,
    cacheControl: string,
  ) => Promise<void>;
  warn?: (message: string) => void;
}

export interface SyncBlogInput {
  token: string;
  databaseId: string;
}

interface ImageBlock {
  type: 'image';
  src: string;
  alt?: string;
}

function isImageBlock(block: unknown): block is ImageBlock {
  if (typeof block !== 'object' || block === null) return false;
  const candidate = block as { type?: unknown; src?: unknown };
  return candidate.type === 'image' && typeof candidate.src === 'string';
}

function isCdnUrl(url: string): boolean {
  return url === CDN_BASE || url.startsWith(`${CDN_BASE}/`);
}

/**
 * Picks the file extension for a mirrored image from the source URL pathname.
 * The download itself is the uploader's job, so this never touches the network;
 * unknown or missing extensions fall back to `.jpg`.
 */
function imageExtension(url: string): string {
  try {
    const extension = extname(new URL(url).pathname).toLowerCase();
    if (IMAGE_EXTENSIONS.has(extension)) return extension;
  } catch {
    // Not a parseable URL: use the default extension below.
  }
  return '.jpg';
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Rewrites every external cover and inline image URL of `posts` to its CDN URL
 * by calling `uploadImage`. Posts are mapped immutably. A failed upload warns
 * and degrades instead of dropping the post: the cover becomes `null` and the
 * image block becomes a paragraph carrying its alt text. URLs already on the
 * CDN are kept as they are.
 */
export async function mirrorPostImages(
  posts: Post[],
  uploadImage: UploadImage,
  warn: (message: string) => void = (message) => console.warn(message),
): Promise<Post[]> {
  const mirrored: Post[] = [];

  for (const post of posts) {
    let coverR2Url = post.coverR2Url;
    if (coverR2Url && !isCdnUrl(coverR2Url)) {
      try {
        coverR2Url = await uploadImage(
          coverR2Url,
          post.slug,
          `cover${imageExtension(coverR2Url)}`,
        );
      } catch (error) {
        warn(`Could not mirror cover of "${post.slug}": ${errorMessage(error)}`);
        coverR2Url = null;
      }
    }

    const blocks: unknown[] = [];
    let imageIndex = 0;
    for (const block of post.blocks) {
      if (!isImageBlock(block)) {
        blocks.push(block);
        continue;
      }

      imageIndex += 1;
      if (isCdnUrl(block.src)) {
        blocks.push(block);
        continue;
      }

      const filename = `${post.slug}-${imageIndex}${imageExtension(block.src)}`;
      try {
        blocks.push({ ...block, src: await uploadImage(block.src, post.slug, filename) });
      } catch (error) {
        warn(`Could not mirror image "${block.src}" of "${post.slug}": ${errorMessage(error)}`);
        blocks.push({ type: 'paragraph', text: block.alt ?? '' });
      }
    }

    mirrored.push({ ...post, coverR2Url, blocks });
  }

  return mirrored;
}

/**
 * Fetches every Published post including blocks, mirrors its images and
 * publishes the serialized index. `input` names the Notion database the real
 * fetcher reads; callers that inject `deps.fetchPosts` already bound it.
 */
export async function syncBlogToR2(
  deps: SyncBlogDeps,
  input: SyncBlogInput,
): Promise<Post[]> {
  void input;

  const fetched = await deps.fetchPosts(true);
  const posts = await mirrorPostImages(fetched, deps.uploadImage, deps.warn);

  const indexKey = buildBlogIndexKey();
  await deps.uploadIndex(
    indexKey,
    serializePosts(posts),
    'application/json',
    blogCacheControl(indexKey),
  );

  return posts;
}

interface UploadImageToR2Input {
  client: S3Client;
  bucket: string;
  url: string;
  slug: string;
  filename: string;
}

/**
 * Downloads one image and stores it in R2, returning its object key. Rejects
 * non-https URLs and bodies over 10 MB, and keeps the response's content type.
 */
async function uploadImageToR2({
  client,
  bucket,
  url,
  slug,
  filename,
}: UploadImageToR2Input): Promise<string> {
  if (new URL(url).protocol !== 'https:') {
    throw new Error(`Refusing to download a non-https image: ${url}`);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Image download failed (${response.status} ${response.statusText}): ${url}`);
  }

  const contentLength = response.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_IMAGE_BYTES) {
    throw new Error(`Image is larger than ${MAX_IMAGE_BYTES} bytes: ${url}`);
  }

  const body = new Uint8Array(await response.arrayBuffer());
  if (body.byteLength > MAX_IMAGE_BYTES) {
    throw new Error(`Image is larger than ${MAX_IMAGE_BYTES} bytes: ${url}`);
  }

  const contentType =
    response.headers.get('content-type')?.split(';')[0]?.trim() || 'application/octet-stream';
  const key = buildR2Key(slug, filename);

  await uploadObject({
    client,
    bucket,
    key,
    body,
    contentType,
    cacheControl: blogCacheControl(key),
  });

  return key;
}

function isDirectRun(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;

  try {
    const entryPath = realpathSync(entry);
    const modulePath = realpathSync(fileURLToPath(import.meta.url));

    return process.platform === 'win32'
      ? entryPath.toLowerCase() === modulePath.toLowerCase()
      : entryPath === modulePath;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const token = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;

  if (!token || !databaseId) {
    const missingNotion: string[] = [];
    if (!token) missingNotion.push('NOTION_TOKEN');
    if (!databaseId) missingNotion.push('NOTION_DATABASE_ID');
    throw new Error(`Missing Notion environment variables: ${missingNotion.join(', ')}`);
  }

  const config = readR2Env();
  const client = createR2Client(config);
  const uploaded: string[] = [];

  const posts = await syncBlogToR2(
    {
      fetchPosts: (includeBlocks) => fetchPublishedPosts({ token, databaseId, includeBlocks }),
      uploadImage: async (url, slug, filename) => {
        const key = await uploadImageToR2({ client, bucket: config.bucket, url, slug, filename });
        uploaded.push(key);
        return `${CDN_BASE}/${key}`;
      },
      uploadIndex: async (key, body, contentType, cacheControl) => {
        uploaded.push(
          await uploadObject({
            client,
            bucket: config.bucket,
            key,
            body,
            contentType,
            cacheControl,
          }),
        );
      },
      warn: (message) => console.warn(message),
    },
    { token, databaseId },
  );

  for (const key of uploaded) {
    console.log(`Uploaded ${key}`);
  }
  console.log(`Published ${posts.length} post(s) to ${buildBlogIndexKey()}`);
}

if (isDirectRun()) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
