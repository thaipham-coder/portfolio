#!/usr/bin/env node
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchPublishedPosts } from '../src/notion.ts';
import { writePosts } from '../src/sync.ts';

export interface SyncEnv {
  token: string;
  databaseId: string;
}

/**
 * Fetches every Published post from Notion and writes it as JSON into
 * `outDir`. Returns the paths of the written files.
 */
export async function runSync(outDir: string, env: SyncEnv): Promise<string[]> {
  const posts = await fetchPublishedPosts({ token: env.token, databaseId: env.databaseId });
  return writePosts(posts, outDir);
}

/** Default output is `portfolio/content/blog`, resolved from this file, not cwd. */
export function defaultOutDir(): string {
  return fileURLToPath(new URL('../../../content/blog/', import.meta.url));
}

function isDirectRun(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;

  const normalize = (value: string) =>
    process.platform === 'win32' ? value.toLowerCase() : value;

  return normalize(resolve(entry)) === normalize(fileURLToPath(import.meta.url));
}

async function main(): Promise<void> {
  const token = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;

  if (!token || !databaseId) {
    const missing: string[] = [];
    if (!token) missing.push('NOTION_TOKEN');
    if (!databaseId) missing.push('NOTION_DATABASE_ID');
    throw new Error(`Missing Notion environment variables: ${missing.join(', ')}`);
  }

  const outDir = process.env.BLOG_CONTENT_DIR ?? defaultOutDir();
  const written = await runSync(outDir, { token, databaseId });
  console.log(`Wrote ${written.length} post(s) to ${outDir}`);
}

if (isDirectRun()) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
