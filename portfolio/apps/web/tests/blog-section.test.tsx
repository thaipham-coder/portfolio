import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Post } from '@thaipham-coder/blog';
import { BlogSection } from '@/components/blog-section';

afterEach(cleanup);

const posts: Post[] = [
  { slug: 'hello-world', title: 'Hello world', status: 'Published', tags: ['AI'], publishedAt: '2026-11-01', excerpt: 'Bài đầu', coverR2Url: null, blocks: ['Nội dung bài đầu', { text: 'Đoạn hai' }] },
];

it('mở đúng bài theo expandedKey và gọi onExpand(null) khi đóng', () => {
  const onExpand = vi.fn();
  render(<BlogSection posts={[...posts]} expandedKey="post:hello-world" onExpand={onExpand} />);
  expect(screen.getByText('Nội dung bài đầu')).toBeTruthy();
  expect(screen.getByText('Đoạn hai')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Hello world/ }));
  expect(onExpand).toHaveBeenCalledWith(null);
});

it('không render nội dung block khi chưa mở', () => {
  render(<BlogSection posts={[...posts]} expandedKey={null} onExpand={vi.fn()} />);
  expect(screen.queryByText('Nội dung bài đầu')).toBeNull();
});
