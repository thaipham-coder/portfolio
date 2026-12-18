import type { Post } from "@thaipham-coder/blog";
import { cacheLife, cacheTag } from "next/cache";

/**
 * The blog content is published to R2 and served through the CDN, so the web
 * app reads it at runtime instead of from files in the repo. Overridable for
 * local development and tests; the variable is read by name so the remote
 * cache key survives deploys.
 */
const DEFAULT_CONTENT_URL = "https://cdn.phamhongthai.cv/blog/posts.json";

function isPost(entry: unknown): entry is Post {
  if (!entry || typeof entry !== "object") return false;
  const candidate = entry as Partial<Post>;
  return (
    typeof candidate.slug === "string" &&
    candidate.slug.length > 0 &&
    typeof candidate.title === "string" &&
    candidate.title.length > 0
  );
}

/** Every Published post, newest first, fetched from the CDN. */
export async function getAllPosts(): Promise<Post[]> {
  "use cache: remote";
  cacheTag("posts");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const url = process.env.BLOG_CONTENT_URL ?? DEFAULT_CONTENT_URL;
  let response: Response;
  try {
    response = await fetch(url);
  } catch (error) {
    console.warn(
      `Could not load blog posts from ${url}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return [];
  }

  if (!response.ok) {
    console.warn(
      `Could not load blog posts from ${url}: ${response.status} ${response.statusText}`,
    );
    return [];
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error(`Expected an array of blog posts from ${url}`);
  }

  return data
    .filter((entry): entry is Post => {
      if (isPost(entry)) return true;
      console.warn(`Skipping malformed blog post from ${url}`);
      return false;
    })
    .filter((post) => post.status === "Published")
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}

export async function getPostBySlug(slug: string): Promise<Post | undefined> {
  const posts = await getAllPosts();
  return posts.find((post) => post.slug === slug);
}
