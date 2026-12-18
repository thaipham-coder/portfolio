import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Post } from './types.js';

/**
 * Turns arbitrary input into a safe file-name slug: lower-case, every
 * character outside `[a-z0-9-]` replaced by `-`, repeated `-` collapsed and
 * leading/trailing `-` trimmed. `../../etc/passwd` becomes `etc-passwd`.
 */
export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function serializePosts(posts: Post[]): string {
  return `${JSON.stringify(posts, null, 2)}\n`;
}

export async function writePosts(posts: Post[], outDir: string): Promise<string[]> {
  await mkdir(outDir, { recursive: true });

  const written: string[] = [];
  for (const post of posts) {
    const slug = sanitizeSlug(post.slug);
    if (!slug) {
      throw new Error(
        `Refusing to write post with empty slug after sanitizing: ${JSON.stringify(post.slug)}`,
      );
    }

    const filePath = join(outDir, `${slug}.json`);
    await writeFile(filePath, `${JSON.stringify({ ...post, slug }, null, 2)}\n`, 'utf8');
    written.push(filePath);
  }

  return written;
}
