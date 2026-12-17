import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SampleProjectsSection } from '@/components/sample/page/projects';
import { projects } from '@/data/sample/portfolio';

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

it('hiện 2 card đầu và tiến khi bấm Next', async () => {
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  expect(screen.getByText(projects[0].name)).toBeTruthy();
  expect(screen.getByText(projects[1].name)).toBeTruthy();
  expect(screen.queryByText(projects[3].name)).toBeNull();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
  });
  expect(screen.getByText(projects[3].name)).toBeTruthy();
});

it('ảnh hỏng thì fallback tên dự án', () => {
  const { container } = render(<SampleProjectsSection onAskAgent={() => {}} />);
  const img = container.querySelector('img') as HTMLImageElement;
  fireEvent.error(img);
  expect(screen.getAllByText(projects[0].name).length).toBeGreaterThan(1);
});

it('không tự chạy khi prefers-reduced-motion', () => {
  stubMatchMedia((q) => q.includes('prefers-reduced-motion'));
  vi.useFakeTimers();
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  act(() => {
    vi.advanceTimersByTime(4000);
  });
  expect(screen.queryByText(projects[3].name)).toBeNull();
});

it('tự chạy sau 3.5s khi không giảm chuyển động', async () => {
  vi.useFakeTimers();
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  await act(async () => {
    vi.advanceTimersByTime(3600);
  });
  expect(screen.getByText(projects[3].name)).toBeTruthy();
});

it('bấm Ask gọi onAskAgent', () => {
  const onAskAgent = vi.fn();
  render(<SampleProjectsSection onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getAllByRole('button', { name: /Ask Bloom/ })[0]);
  expect(onAskAgent).toHaveBeenCalledOnce();
});
