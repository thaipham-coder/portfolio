'use client';

import { SectionHeading } from '@thaipham-coder/ui/components/SectionHeading';
import type { Post } from '@thaipham-coder/blog';
import { PostList } from '@/components/presentational/post-list';

export interface BlogSectionProps {
  posts: Post[];
  expandedKey: string | null;
  onExpand: (key: string | null) => void;
}

/**
 * The blog section: heading plus the post accordion. The wrapper that owns
 * `id="blog"` lives in `ContentView`, so this section never emits an id of its
 * own.
 */
export function BlogSection({ posts, expandedKey, onExpand }: BlogSectionProps) {
  return (
    <section className="flex flex-col gap-10">
      <SectionHeading
        eyebrow="Blog"
        title="Ghi chép & bài viết"
        description="Những ghi chú về phát triển web, vận hành hạ tầng và cách tôi dùng AI/LLM trong công việc."
      />

      <PostList posts={posts} expandedKey={expandedKey} onExpand={onExpand} />
    </section>
  );
}
