'use client';

import { SectionHeading } from '@thaipham-coder/ui/components/SectionHeading';
import type { Post } from '@thaipham-coder/blog';
import { postBlockText } from '@/lib/post-blocks';

export interface BlogSectionProps {
  posts: Post[];
  expandedKey: string | null;
  onExpand: (key: string | null) => void;
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * The blog list as an accordion. The wrapper that owns `id="blog"` lives in
 * `ContentView`, so this section never emits an id of its own.
 */
export function BlogSection({ posts, expandedKey, onExpand }: BlogSectionProps) {
  return (
    <section className="flex flex-col gap-10">
      <SectionHeading
        eyebrow="Blog"
        title="Ghi chép & bài viết"
        description="Những ghi chú về phát triển web, vận hành hạ tầng và cách tôi dùng AI/LLM trong công việc."
      />

      {posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Chưa có bài viết nào được xuất bản.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {posts.map((post) => {
            const publishedAt = formatDate(post.publishedAt);
            const isOpen = expandedKey === `post:${post.slug}`;
            const blocks = post.blocks
              .map(postBlockText)
              .filter((text): text is string => Boolean(text));

            return (
              <li
                key={post.slug}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? `post-${post.slug}-content` : undefined}
                  onClick={() => onExpand(isOpen ? null : `post:${post.slug}`)}
                  className="flex w-full flex-wrap items-baseline justify-between gap-2 text-left"
                >
                  <span className="text-lg font-semibold text-foreground">
                    {post.title}
                  </span>
                  {publishedAt ? (
                    <time
                      dateTime={post.publishedAt ?? undefined}
                      className="text-sm text-muted-foreground"
                    >
                      {publishedAt}
                    </time>
                  ) : null}
                </button>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {post.excerpt}
                </p>
                {post.tags.length > 0 ? (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {isOpen ? (
                  <div
                    id={`post-${post.slug}-content`}
                    className="mt-4 flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground"
                  >
                    {blocks.map((text, index) => (
                      <p key={`${text}-${index}`}>{text}</p>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
