#!/usr/bin/env node
/**
 * Uploads blog assets to the Cloudflare R2 bucket that backs
 * https://cdn.phamhongthai.cv, keyed as `blog/<slug>/<filename>`.
 *
 * Usage:
 *   node scripts/upload-r2.ts <slug> <file> [file...]
 *
 * Required environment variables:
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
 */
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

import { sanitizeSlug } from '../packages/blog/src/sync.ts';

/** Fixed object key for the published posts index. Always inside `blog/`. */
const POSTS_KEY = 'blog/posts.json';

const CONTENT_TYPES: Record<string, string> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

/**
 * Builds the object key for a blog asset. The slug is passed through
 * `sanitizeSlug` first, so `../../etc/passwd` can never escape the `blog/`
 * prefix, and the file name is reduced to its base name.
 */
export function buildR2Key(slug: string, filename: string): string {
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    throw new Error(`Refusing to build an R2 key from an empty slug: ${JSON.stringify(slug)}`);
  }

  const safeFilename = basename(filename);
  if (!safeFilename || safeFilename === '.' || safeFilename === '..') {
    throw new Error(
      `Refusing to build an R2 key from an invalid filename: ${JSON.stringify(filename)}`,
    );
  }

  return `blog/${safeSlug}/${safeFilename}`;
}

/** Key of the single published posts index, `blog/posts.json`. */
export function buildBlogIndexKey(): typeof POSTS_KEY {
  return POSTS_KEY;
}

/**
 * Cache-Control for a blog object: the posts index must be revalidated on every
 * read, while images are cached briefly so an overwritten asset refreshes soon.
 */
export function blogCacheControl(key: string): 'no-cache' | 'public, max-age=300' {
  return key === POSTS_KEY ? 'no-cache' : 'public, max-age=300';
}

export interface R2Env {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
}

/** Reads the R2 credentials from the environment, listing every missing variable. */
export function readR2Env(env: NodeJS.ProcessEnv = process.env): R2Env {
  const accountId = env.R2_ACCOUNT_ID;
  const accessKeyId = env.R2_ACCESS_KEY_ID;
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY;
  const bucket = env.R2_BUCKET;

  const missing: string[] = [];
  if (!accountId) missing.push('R2_ACCOUNT_ID');
  if (!accessKeyId) missing.push('R2_ACCESS_KEY_ID');
  if (!secretAccessKey) missing.push('R2_SECRET_ACCESS_KEY');
  if (!bucket) missing.push('R2_BUCKET');

  if (missing.length > 0) {
    throw new Error(`Missing R2 environment variables: ${missing.join(', ')}`);
  }

  return { accountId, accessKeyId, secretAccessKey, bucket } as R2Env;
}

/** S3-compatible client pointed at the R2 endpoint for the given account. */
export function createR2Client(config: R2Env): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export interface UploadObjectInput {
  client: S3Client;
  bucket: string;
  key: string;
  body: string | Uint8Array;
  contentType: string;
  cacheControl?: string;
}

/**
 * Puts one object into the bucket and returns its key. Cache-Control defaults to
 * `blogCacheControl(key)`, so the index is never cached and images expire fast.
 */
export async function uploadObject({
  client,
  bucket,
  key,
  body,
  contentType,
  cacheControl,
}: UploadObjectInput): Promise<string> {
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: cacheControl ?? blogCacheControl(key),
    }),
  );

  return key;
}

export interface UploadFilesInput {
  client: S3Client;
  bucket: string;
  slug: string;
  files: string[];
}

/** Uploads every file under `blog/<slug>/` and returns the created object keys. */
export async function uploadFiles({
  client,
  bucket,
  slug,
  files,
}: UploadFilesInput): Promise<string[]> {
  const uploaded: string[] = [];

  for (const file of files) {
    const key = buildR2Key(slug, file);
    const body = await readFile(file);

    uploaded.push(
      await uploadObject({
        client,
        bucket,
        key,
        body,
        contentType: CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      }),
    );
  }

  return uploaded;
}

export function parseArgs(args: string[]): { slug: string; files: string[] } {
  const [slug, ...files] = args;
  if (!slug || files.length === 0) {
    throw new Error('Usage: node scripts/upload-r2.ts <slug> <file> [file...]');
  }
  return { slug, files };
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
  const { slug, files } = parseArgs(process.argv.slice(2));
  const config = readR2Env();
  const client = createR2Client(config);

  const uploaded = await uploadFiles({ client, bucket: config.bucket, slug, files });
  for (const key of uploaded) {
    console.log(`Uploaded ${key}`);
  }
}

if (isDirectRun()) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
