import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChatView } from '@/components/agent/chat-view';
import type { ThreadItem } from '@/components/agent/types';

afterEach(cleanup);

const items: ThreadItem[] = [
  {
    kind: 'chat',
    id: 'chat:1',
    message: { id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Xin chào' }] },
  },
];

it('có nút cuộn xuống đáy mang nhãn tiếng Việt và hướng end', () => {
  render(<ChatView items={items} emptyLabel="" />);

  const button = screen.getByRole('button', { name: 'Cuộn xuống dưới cùng' });
  expect(button.dataset.direction).toBe('end');
});
