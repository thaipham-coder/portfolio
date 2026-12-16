import type { Post } from '@thaipham-coder/blog';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentConsole } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import type { ChatLike } from '@/components/agent/types';
import { profile } from '@/data/profile';

afterEach(cleanup);

const posts: Post[] = [];

function fakeChat(): ChatLike {
  return {
    messages: [],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
  };
}

it('thread giữ nguyên khi console unmount rồi mount lại (đổi mode)', async () => {
  const chat = fakeChat();
  const tree = () => (
    <AgentConsoleProvider chat={chat} profile={profile} posts={posts} onOpenBooking={vi.fn()}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
  const { rerender } = render(tree());
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: '/help' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  expect(await screen.findByText(/\/clear/)).toBeTruthy();

  rerender(
    <AgentConsoleProvider chat={chat} profile={profile} posts={posts} onOpenBooking={vi.fn()}>
      <span>Trang</span>
    </AgentConsoleProvider>,
  );
  rerender(tree());
  expect(await screen.findByText(/\/clear/)).toBeTruthy();
});
