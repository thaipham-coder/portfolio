import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChatView } from '@/components/agent/chat-view';
import type { ChatPartLike, ThreadItem } from '@/components/agent/types';

afterEach(cleanup);

function thread(parts: ChatPartLike[]): ThreadItem[] {
  return [{ kind: 'chat', id: 'chat:1', message: { id: '1', role: 'assistant', parts } }];
}

it('busy mà chưa có part: Đang suy nghĩ', () => {
  render(<ChatView items={thread([])} emptyLabel="trống" busy />);
  expect(screen.getByRole('status').textContent).toContain('Đang suy nghĩ');
});

it('text đang stream: Đang viết', () => {
  render(
    <ChatView items={thread([{ type: 'text', state: 'streaming', text: 'Xin chào' }])} emptyLabel="trống" busy />,
  );
  expect(screen.getByRole('status').textContent).toContain('Đang viết');
});

it('tool đang chạy: Đang chạy', () => {
  render(
    <ChatView items={thread([{ type: 'tool-go', state: 'input-available' }])} emptyLabel="trống" busy />,
  );
  expect(screen.getByText('Đang chạy…')).toBeTruthy();
});

it('tool đang chạy ưu tiên hơn text đang stream', () => {
  render(
    <ChatView
      items={thread([
        { type: 'text', state: 'streaming', text: 'Xin chào' },
        { type: 'tool-go', state: 'input-available' },
      ])}
      emptyLabel="trống"
      busy
    />,
  );
  expect(screen.getByText('Đang chạy…')).toBeTruthy();
  expect(screen.queryByText('Đang viết…')).toBeNull();
});

it('không busy: không có status row', () => {
  render(
    <ChatView items={thread([{ type: 'text', state: 'streaming', text: 'Xin chào' }])} emptyLabel="trống" />,
  );
  expect(screen.queryByRole('status')).toBeNull();
});
