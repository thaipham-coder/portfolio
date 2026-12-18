import type { Post } from '@thaipham-coder/blog';
import type { Slot } from '@thaipham-coder/scheduling';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ToolWidget, widgetForOutput } from '@/components/agent/tool-widget';
import type { Project } from '@/data/profile';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const project: Project = {
  slug: 'alpha',
  title: 'Alpha',
  description: 'Dự án Alpha',
  tags: ['AI'],
  body: 'Chi tiết Alpha',
};

const slot: Slot = {
  start: '2026-12-17T09:00:00Z',
  end: '2026-12-17T09:30:00Z',
  available: true,
};

it('renders a card from output without profile/posts props', () => {
  render(<ToolWidget output={{ kind: 'projects', items: [project] }} />);
  expect(screen.getByText(project.title)).toBeTruthy();
});

it('renders no card for get_profile', () => {
  const { container } = render(<ToolWidget output={{ kind: 'profile', name: 'X' }} />);
  expect(container.firstChild).toBeNull();
});

it('renders no card for a foreign object', () => {
  const { container } = render(<ToolWidget output={{ kind: 'projects', items: 'nope' }} />);
  expect(container.firstChild).toBeNull();
});

it('renders the experience card', () => {
  const experiences = [
    {
      company: 'Alpha Corp',
      role: 'Frontend Engineer',
      period: '2024 - 2026',
      description: 'Xây dựng giao diện.',
    },
  ];
  render(<ToolWidget output={{ kind: 'experience', experiences, education: 'Đại học ABC' }} />);
  expect(screen.getByText('Alpha Corp')).toBeTruthy();
  expect(screen.getByText('Đại học ABC')).toBeTruthy();
});

it('renders the blog card', () => {
  const post: Post = {
    slug: 'hello-world',
    title: 'Hello world',
    status: 'Published',
    tags: [],
    publishedAt: '2026-11-01',
    excerpt: 'Bài đầu',
    coverR2Url: null,
    blocks: [],
  };
  render(<ToolWidget output={{ kind: 'blog', items: [post] }} />);
  expect(screen.getByText(post.title)).toBeTruthy();
});

it('booking card only calls onOpenBooking, never /api/book', () => {
  const onOpenBooking = vi.fn();
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  render(
    <ToolWidget
      output={{
        kind: 'availability',
        date: '2026-12-17',
        slots: [slot],
        timezone: 'Asia/Ho_Chi_Minh',
      }}
      onOpenBooking={onOpenBooking}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: /mở form đặt lịch/i }));
  expect(onOpenBooking).toHaveBeenCalledTimes(1);
  expect(fetchSpy).not.toHaveBeenCalledWith('/api/book', expect.anything());
});

it('widgetForOutput rejects malformed objects', () => {
  expect(widgetForOutput({ kind: 'projects', items: 'nope' })).toBeUndefined();
  expect(
    widgetForOutput({ kind: 'availability', date: '2026-12-17', slots: [], timezone: 1 }),
  ).toBeUndefined();
});

it('booking card without onOpenBooking shows no booking button', () => {
  render(
    <ToolWidget
      output={{ kind: 'availability', date: '2026-12-17', slots: [], timezone: 'UTC' }}
    />,
  );
  expect(screen.queryByRole('button', { name: /mở form đặt lịch/i })).toBeNull();
});

it('widgetForOutput accepts the slot error output', () => {
  expect(
    widgetForOutput({
      kind: 'availability',
      date: '2026-12-17',
      slots: [],
      timezone: 'UTC',
      error: 'Không tải được khung giờ trống. Vui lòng thử lại.',
    })?.kind,
  ).toBe('availability');
});
