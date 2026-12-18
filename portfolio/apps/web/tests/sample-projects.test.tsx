import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SampleProjectsSection } from '@/components/sample/page/projects';
import { profile } from '@/data/profile';

const projects = profile.projects;

function stubMatchMedia(matches: (query: string) => boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches(query),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

beforeEach(() => {
  stubMatchMedia((q) => q.includes('min-width: 640px'));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('hiện 2 card đầu và tiến khi bấm Dự án sau', async () => {
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  expect(screen.getAllByText(projects[0].title).length).toBeGreaterThan(0);
  expect(screen.getAllByText(projects[1].title).length).toBeGreaterThan(0);
  expect(screen.queryByText(projects[3].title)).toBeNull();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Dự án sau' }));
  });
  expect(screen.getAllByText(projects[3].title).length).toBeGreaterThan(0);
});

it('cover không có ảnh thì fallback dot-grid + tên dự án', () => {
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  expect(screen.getAllByText(projects[0].title).length).toBeGreaterThan(1);
  expect(document.querySelector('.dot-grid')).toBeTruthy();
});

it('mở rộng body chi tiết của dự án', () => {
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  expect(screen.queryByText(projects[0].body)).toBeNull();
  fireEvent.click(screen.getAllByRole('button', { name: /Xem chi tiết/ })[0]);
  expect(screen.getByText(projects[0].body)).toBeTruthy();
});

it('giữ chi tiết đang mở khi carousel định chuyển', async () => {
  vi.useFakeTimers();
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  fireEvent.click(screen.getAllByRole('button', { name: /Xem chi tiết/ })[0]);
  expect(screen.getByText(projects[0].body)).toBeTruthy();
  await act(async () => {
    vi.advanceTimersByTime(4000);
  });
  expect(screen.getByText(projects[0].body)).toBeTruthy();
});

it('không tự chạy khi prefers-reduced-motion', () => {
  stubMatchMedia((q) => q.includes('prefers-reduced-motion'));
  vi.useFakeTimers();
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  act(() => {
    vi.advanceTimersByTime(4000);
  });
  expect(screen.queryByText(projects[3].title)).toBeNull();
});

it('bấm Hỏi trợ lý gọi onAskAgent', () => {
  const onAskAgent = vi.fn();
  render(<SampleProjectsSection onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getAllByRole('button', { name: /Hỏi trợ lý/ })[0]);
  expect(onAskAgent).toHaveBeenCalledOnce();
});
