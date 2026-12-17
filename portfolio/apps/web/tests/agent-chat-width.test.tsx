import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AgentConsole, type ChatLike } from '@/components/agent-console';
import { ChatView } from '@/components/agent/chat-view';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import { profile } from '@/data/profile';

const useChatMock = vi.hoisted(() => vi.fn());

vi.mock('@ai-sdk/react', () => ({ useChat: useChatMock }));

afterEach(cleanup);

beforeEach(() => {
  useChatMock.mockReset();
  useChatMock.mockReturnValue({
    messages: [],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
  });
});

it('thread căn giữa và giới hạn max-w-2xl như màn hình chào', () => {
  const { container } = render(
    <ChatView
      items={[
        {
          kind: 'chat',
          id: 'chat:1',
          message: { id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Xin chào' }] },
        },
      ]}
      emptyLabel=""
    />,
  );

  const content = container.querySelector('[data-slot="message-scroller-content"]');
  expect(content).not.toBeNull();
  expect(content?.classList.contains('mx-auto')).toBe(true);
  expect(content?.classList.contains('max-w-2xl')).toBe(true);
});

it('ô nhập ghim đáy cũng nằm trong cột max-w-2xl', () => {
  const chat: ChatLike = {
    messages: [
      { id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Xin chào' }] },
    ],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
  };
  useChatMock.mockReturnValue(chat);

  render(
    <AgentConsoleProvider profile={profile} posts={[]} onOpenBooking={vi.fn()}>
      <AgentConsole />
    </AgentConsoleProvider>,
  );

  const form = screen.getByRole('form', { name: 'Console lệnh' });
  const column = form.parentElement;
  expect(column?.classList.contains('mx-auto')).toBe(true);
  expect(column?.classList.contains('max-w-2xl')).toBe(true);
});
