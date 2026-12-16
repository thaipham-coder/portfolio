import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Post } from '@thaipham-coder/blog';
import { BlogSection } from '@/components/blog-section';
import { PostList } from '@/components/presentational/post-list';

afterEach(cleanup);

const posts: Post[] = [
  { slug: 'hello-world', title: 'Hello world', status: 'Published', tags: ['AI'], publishedAt: '2026-11-01', excerpt: 'Bài đầu', coverR2Url: null, blocks: ['Nội dung bài đầu', { text: 'Đoạn hai' }] },
];

it('mở đúng bài theo expandedKey và gọi onExpand(null) khi đóng', () => {
  const onExpand = vi.fn();
  render(<PostList posts={[...posts]} expandedKey="post:hello-world" onExpand={onExpand} />);
  expect(screen.getByText('Nội dung bài đầu')).toBeTruthy();
  expect(screen.getByText('Đoạn hai')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Hello world/ }));
  expect(onExpand).toHaveBeenCalledWith(null);
});

it('không render nội dung block khi chưa mở', () => {
  render(<PostList posts={[...posts]} expandedKey={null} onExpand={vi.fn()} />);
  expect(screen.queryByText('Nội dung bài đầu')).toBeNull();
});

it('tiêu đề là text thường khi không có onExpand', () => {
  render(<PostList posts={[...posts]} />);
  expect(screen.getByText('Hello world')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

it('hiện thông báo khi chưa có bài viết', () => {
  render(<PostList posts={[]} />);
  expect(screen.getByText('Chưa có bài viết nào được xuất bản.')).toBeTruthy();
});

it('BlogSection giữ heading và chuyển props xuống PostList', () => {
  const onExpand = vi.fn();
  render(<BlogSection posts={[...posts]} expandedKey="post:hello-world" onExpand={onExpand} />);
  expect(screen.getByText('Ghi chép & bài viết')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Hello world/ }));
  expect(onExpand).toHaveBeenCalledWith(null);
});
