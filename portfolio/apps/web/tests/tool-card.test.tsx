import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ToolCard } from '@/components/agent/tool-card';

afterEach(cleanup);

const base = { type: 'tool-go', toolName: 'go', state: 'output-available' };

it('go hiện đích đã mở', () => {
  render(<ToolCard part={{ ...base, input: { destination: 'blog' }, output: { ok: true } }} />);
  expect(screen.getByText('blog')).toBeTruthy();
});

it('filter hiện tag', () => {
  render(<ToolCard part={{ type: 'tool-filter', toolName: 'filter', state: 'output-available', input: { tag: 'nextjs' }, output: { ok: true } }} />);
  expect(screen.getByText('nextjs')).toBeTruthy();
});

it('book_submit hiện trạng thái chờ xác nhận', () => {
  render(<ToolCard part={{ type: 'tool-book_submit', toolName: 'book_submit', state: 'approval-requested' }} />);
  expect(screen.getByText('Chờ xác nhận')).toBeTruthy();
});

it('tool lạ không render gì', () => {
  const { container } = render(<ToolCard part={{ type: 'tool-unknown', toolName: 'unknown', state: 'output-available', output: {} }} />);
  expect(container.firstChild).toBeNull();
});
