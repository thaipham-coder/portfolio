'use client';

import { useState } from 'react';
import type { Post } from '@thaipham-coder/blog';
import { PostList } from '@/components/presentational/post-list';
import { SampleSection } from './section';

/** Blog posts inside the sample page: same accordion the old shell used. */
export function SampleBlogSection({ posts }: { posts: Post[] }) {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  return (
    <SampleSection id="blog" index={3} title="Blog">
      <p className="mb-6 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Ghi chú về phát triển web, vận hành hạ tầng và cách tôi dùng AI/LLM trong công việc.
      </p>
      <PostList posts={posts} expandedKey={expandedKey} onExpand={setExpandedKey} />
    </SampleSection>
  );
}
