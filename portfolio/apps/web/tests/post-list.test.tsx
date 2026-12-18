import { cleanup, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Post } from '@thaipham-coder/blog';
import { PostList } from '@/components/presentational/post-list';

const base: Post = {
  slug: 'hello-world',
  title: 'Xin chào thế giới',
  status: 'Published',
  tags: [],
  publishedAt: null,
  excerpt: '',
  coverR2Url: null,
  blocks: [],
};

describe('PostList', () => {
  it('shows the cover when coverR2Url exists, with a Vietnamese alt', () => {
    render(
      <PostList
        posts={[
          {
            ...base,
            coverR2Url: 'https://cdn.phamhongthai.cv/blog/hello-world/cover.jpg',
          },
        ]}
      />,
    );
    const cover = screen.getByRole('img', { name: /Xin chào thế giới/ });
    expect(cover.getAttribute('alt')).toBe('Ảnh bìa: Xin chào thế giới');
    expect(cover.getAttribute('src')).toBe(
      'https://cdn.phamhongthai.cv/blog/hello-world/cover.jpg',
    );
  });

  it('shows an inline image block and skips broken images when both are null', () => {
    const post: Post = {
      ...base,
      blocks: [
        { type: 'image', src: 'https://cdn.phamhongthai.cv/blog/hello-world/x.jpg', alt: 'Minh hoạ' },
      ],
    };
    render(<PostList posts={[post]} expandedKey={`post:hello-world`} />);
    expect(screen.getByRole('img', { name: 'Minh hoạ' })).toBeTruthy();

    cleanup();

    render(<PostList posts={[base]} expandedKey={`post:hello-world`} />);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });
});
