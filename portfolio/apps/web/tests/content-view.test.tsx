import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Post } from '@thaipham-coder/blog';
import { ContentView } from '@/components/content-view';
import { ExperienceList } from '@/components/presentational/experience-list';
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

it('ExperienceList renders all experience and education without a bridge', () => {
  const experiences = [
    { company: 'Alpha Corp', role: 'Frontend Engineer', period: '2024 - 2026', description: 'Xây dựng giao diện.' },
    { company: 'Beta Ltd', role: 'Backend Engineer', period: '2022 - 2024', description: 'Vận hành hệ thống.' },
  ];
  const education = 'Đại học Công nghệ — Khoa học máy tính';

  render(<ExperienceList experiences={experiences} education={education} />);
  for (const item of experiences) {
    expect(screen.getByText(item.company)).toBeTruthy();
    expect(screen.getByText(item.role)).toBeTruthy();
  }
  expect(screen.getByText(education)).toBeTruthy();
});
