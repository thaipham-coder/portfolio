import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { Post } from '@thaipham-coder/blog';
import { ContentView } from '@/components/content-view';
import { profile } from '@/data/profile';

const posts: Post[] = [
  {
    slug: 'hello-world',
    title: 'Hello world',
    status: 'Published',
    tags: [],
    publishedAt: '2026-11-01',
    excerpt: 'Bài đầu',
    coverR2Url: null,
    blocks: [],
  },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderContent() {
  // BookingSection loads availability after mount: keep the request pending so
  // the test never resolves it into a state update outside act().
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  return render(
    <ContentView profile={profile} posts={posts} detailKey={null} onSectionChange={vi.fn()} />,
  );
}

it('renders the hero from profile', () => {
  renderContent();

  expect(screen.getByRole('heading', { level: 1, name: profile.name })).toBeTruthy();
  expect(screen.getByText(profile.bio)).toBeTruthy();
});

it('renders every experience', () => {
  renderContent();

  for (const experience of profile.experiences) {
    expect(screen.getByText(experience.company)).toBeTruthy();
  }
});

it('renders every project', () => {
  renderContent();

  for (const project of profile.projects) {
    expect(screen.getByText(project.title)).toBeTruthy();
  }
});

it('renders every post', () => {
  renderContent();

  for (const post of posts) {
    expect(screen.getByText(post.title)).toBeTruthy();
  }
});

it('does not advertise unpublished npm packages', () => {
  renderContent();

  expect(document.body.textContent ?? '').not.toContain('pnpm dlx');
});

it('không hiển thị gợi ý lệnh', () => {
  renderContent();

  expect(document.body.textContent ?? '').not.toContain('/go ');
});
