import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Post } from "@thaipham-coder/blog";

/**
 * Next runs from `apps/web`, so the synced blog content lives two levels up
 * in the monorepo at `portfolio/content/blog`.
 */
const CONTENT_DIR = path.resolve(process.cwd(), "../../content/blog");

function readPost(fileName: string): Post {
  const filePath = path.join(CONTENT_DIR, fileName);
  return JSON.parse(readFileSync(filePath, "utf8")) as Post;
}

/** Every Published post, newest first. Drafts and non-JSON files are ignored. */
export function getAllPosts(): Post[] {
  return readdirSync(CONTENT_DIR)
    .filter((fileName) => path.extname(fileName) === ".json")
    .map(readPost)
    .filter((post) => post.status === "Published")
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}

export function getPostBySlug(slug: string): Post | undefined {
  return getAllPosts().find((post) => post.slug === slug);
}
