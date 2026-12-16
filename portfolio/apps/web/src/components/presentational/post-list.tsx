import type { Post } from '@thaipham-coder/blog';
import { postBlockText } from '@/lib/post-blocks';

export interface PostListProps {
  posts: Post[];
  expandedKey?: string | null;
  onExpand?: (key: string | null) => void;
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
 * The blog list as an accordion. The page keeps the section wrapper and
 * heading; this component only renders the entries.
 */
export function PostList({ posts, expandedKey = null, onExpand }: PostListProps) {
  if (posts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Chưa có bài viết nào được xuất bản.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {posts.map((post) => {
        const publishedAt = formatDate(post.publishedAt);
        const isOpen = expandedKey === `post:${post.slug}`;
        const blocks = post.blocks
          .map(postBlockText)
          .filter((text): text is string => Boolean(text));

        const heading = (
          <>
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
          </>
        );

        return (
          <li
            key={post.slug}
            className="rounded-2xl border border-border bg-card p-6 shadow-sm"
          >
            {onExpand ? (
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? `post-${post.slug}-content` : undefined}
                onClick={() => onExpand(isOpen ? null : `post:${post.slug}`)}
                className="flex w-full flex-wrap items-baseline justify-between gap-2 text-left"
              >
                {heading}
              </button>
            ) : (
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                {heading}
              </div>
            )}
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
  );
}
