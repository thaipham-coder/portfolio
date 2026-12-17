import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  formatActivity,
  trackActivity,
} from '@/components/agent/activity-summary';
import { ChatView } from '@/components/agent/chat-view';
import type { ThreadItem } from '@/components/agent/types';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('format có thời gian: làm tròn 1 chữ số', () => {
  expect(formatActivity(4200, 3)).toBe('Đã xong · 4.2s · 3 công cụ');
});

it('format có thời gian ngắn vẫn giữ 1 chữ số', () => {
  expect(formatActivity(1500, 1)).toBe('Đã xong · 1.5s · 1 công cụ');
});

it('format không có thời gian và không có công cụ', () => {
  expect(formatActivity(undefined, 0)).toBe('Đã xong · 0 công cụ');
});

it('message cũ chưa từng busy: không có thời gian', () => {
  expect(trackActivity('m-old', true, false).durationMs).toBeUndefined();
});

it('message đã xong từ trước không tự có thời gian khi có turn mới', () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
  expect(trackActivity('m-old-turn', true, false).durationMs).toBeUndefined();

  now.mockReturnValue(2000);
  expect(trackActivity('m-old-turn', true, true).durationMs).toBeUndefined();

  now.mockReturnValue(5200);
  expect(trackActivity('m-old-turn', true, false).durationMs).toBeUndefined();
});

it('tool vừa trả output, text chưa bắt đầu: summary chưa hiện', () => {
  render(
    <ChatView
      items={[
        {
          kind: 'chat',
          id: 'chat:gap',
          message: {
            id: 'm-gap',
            role: 'assistant',
            parts: [
              {
                type: 'tool-get_projects',
                state: 'output-available',
                output: { kind: 'projects', items: [] },
              },
            ],
          },
        },
      ]}
      emptyLabel=""
      busy
      onFollowUp={vi.fn()}
    />,
  );

  expect(screen.queryByText(/Đã xong/)).toBeNull();
});

it('chat hiện tóm tắt sau khi settled, dù object message đã bị thay thế', () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
  const first: ThreadItem[] = [
    {
      kind: 'chat',
      id: 'chat:integration',
      message: { id: 'm-integration', role: 'assistant', parts: [] },
    },
  ];
  const { rerender } = render(
    <ChatView items={first} emptyLabel="" busy onFollowUp={vi.fn()} />,
  );
  expect(screen.queryByText(/Đã xong/)).toBeNull();

  // Một bước stream thật: text đang chạy → message chưa settle.
  now.mockReturnValue(2000);
  rerender(
    <ChatView
      items={[
        {
          kind: 'chat',
          id: 'chat:integration',
          message: {
            id: 'm-integration',
            role: 'assistant',
            parts: [{ type: 'text', state: 'streaming', text: 'Đang viết' }],
          },
        },
      ]}
      emptyLabel=""
      busy
      onFollowUp={vi.fn()}
    />,
  );
  expect(screen.queryByText(/Đã xong/)).toBeNull();

  now.mockReturnValue(5200);
  const second: ThreadItem[] = [
    {
      kind: 'chat',
      id: 'chat:integration',
      message: {
        id: 'm-integration',
        role: 'assistant',
        parts: [
          {
            type: 'tool-get_projects',
            state: 'output-available',
            output: { kind: 'projects', items: [] },
          },
          { type: 'text', state: 'done', text: 'Xong.' },
        ],
      },
    },
  ];
  rerender(<ChatView items={second} emptyLabel="" busy={false} onFollowUp={vi.fn()} />);

  expect(screen.getByText('Đã xong · 4.2s · 1 công cụ')).toBeTruthy();
});

it('đo từ lúc message xuất hiện đến lúc settled', () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
  expect(trackActivity('m1', false, true).durationMs).toBeUndefined();

  now.mockReturnValue(5200);
  const done = trackActivity('m1', true, false);
  expect(done.durationMs).toBe(4200);
  expect(trackActivity('m1', true, false).durationMs).toBe(4200);
});
