import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Post } from '@thaipham-coder/blog';
import { ContentView } from '@/components/content-view';
import { profile } from '@/data/profile';
import { PIPELINES } from '@/data/pipelines';

const posts: Post[] = [
  { slug: 'hello-world', title: 'Hello world', status: 'Published', tags: [], publishedAt: '2026-11-01', excerpt: 'Bài đầu', coverR2Url: null, blocks: ['Nội dung bài đầu'] },
];

// BookingSection loads availability after mount: keep the request pending so
// the test never resolves it into a state update outside act().
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubPendingFetch() {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
}

it('render đủ 6 section với id tương ứng', () => {
  stubPendingFetch();
  render(
    <ContentView profile={profile} posts={posts} detailKey={null} onSectionChange={vi.fn()} />,
  );
  for (const id of ['about', 'experience', 'projects', 'blog', 'book', 'how-it-works']) {
    expect(document.getElementById(id)).toBeTruthy();
  }
  for (const experience of profile.experiences) {
    expect(screen.getByText(experience.company)).toBeTruthy();
  }
  for (const pipeline of PIPELINES) {
    expect(screen.getByText(pipeline.title)).toBeTruthy();
  }
});

it('giữ booking form và filter dự án mount khi đổi detailKey', () => {
  stubPendingFetch();
  const { rerender } = render(
    <ContentView profile={profile} posts={posts} detailKey={null} onSectionChange={vi.fn()} />,
  );
  const beforeBooking = document.querySelector('[data-booking-root]');
  const beforeFilter = screen.getByText(/Filter:/);
  rerender(
    <ContentView profile={profile} posts={posts} detailKey="post:hello-world" onSectionChange={vi.fn()} />,
  );
  expect(document.querySelector('[data-booking-root]')).toBe(beforeBooking);
  expect(screen.getByText(/Filter:/)).toBe(beforeFilter);
});
