import { cleanup, render } from '@testing-library/react';
import type { Post } from '@thaipham-coder/blog';
import { afterEach, expect, it } from 'vitest';
import { SamplePageView } from '@/components/sample/page-view';
import { SITE_SECTIONS } from '@/data/site';

const posts = [
  {
    slug: 'hello-world',
    title: 'Xin chào thế giới',
    status: 'Published',
    tags: [],
    publishedAt: '2026-12-11T00:00:00.000Z',
    excerpt: 'Bài đầu',
    coverR2Url: null,
    blocks: [],
  },
] as Post[];

afterEach(cleanup);

it('render hero, đủ 8 section (gồm blog) và footer trong vùng cuộn riêng', () => {
  const { container } = render(
    <SamplePageView
      posts={posts}
      onSectionChange={() => {}}
      onAskAgent={() => {}}
      onOpenBooking={() => {}}
    />,
  );
  for (const section of SITE_SECTIONS) {
    expect(container.ownerDocument.getElementById(section.id)).toBeTruthy();
  }
  expect(container.querySelector('[data-sample-progress]')).toBeTruthy();
  expect(container.querySelector('[data-sample-scroll]')).toBeTruthy();
  expect(container.textContent).toContain('Xin chào thế giới');
});
