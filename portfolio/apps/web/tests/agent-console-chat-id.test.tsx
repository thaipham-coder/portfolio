import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AgentConsoleProvider,
  useAgentConsole,
} from '@/components/agent/use-agent-console';
import { profile } from '@/data/profile';
import type { ChatLike } from '@/components/agent/types';

afterEach(cleanup);

function fakeChat(sendMessage: ReturnType<typeof vi.fn>): ChatLike {
  return {
    messages: [],
    sendMessage: sendMessage as ChatLike['sendMessage'],
    addToolOutput: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
    stop: vi.fn(),
  };
}

function Probe() {
  const { submit, newChat } = useAgentConsole();
  return (
    <>
      <button onClick={() => void submit('xin chào')}>send</button>
      <button onClick={() => newChat()}>new</button>
    </>
  );
}

function setup() {
  const sendMessage = vi.fn();
  render(
    <AgentConsoleProvider chat={fakeChat(sendMessage)} profile={profile} posts={[]} onOpenBooking={() => {}}>
      <Probe />
    </AgentConsoleProvider>,
  );
  fireEvent.click(screen.getByText('send'));
  return sendMessage;
}

function chatIdOf(sendMessage: ReturnType<typeof vi.fn>, call: number): string {
  return (sendMessage.mock.calls[call][1] as { body: { chatId: string } }).body.chatId;
}

describe('agent console chat id', () => {
  it('gửi chatId của session hiện tại trong body', () => {
    const sendMessage = setup();
    const [, options] = sendMessage.mock.calls[0] as [unknown, { body: { chatId: string } }];
    expect(sendMessage.mock.calls[0][0]).toEqual({ text: 'xin chào' });
    expect(typeof options.body.chatId).toBe('string');
    expect(options.body.chatId.length).toBeGreaterThan(0);
  });

  it('giữ nguyên chatId giữa các lượt và đổi sau khi tạo chat mới', () => {
    const sendMessage = setup();
    const first = chatIdOf(sendMessage, 0);
    fireEvent.click(screen.getByText('send'));
    expect(chatIdOf(sendMessage, 1)).toBe(first);
    fireEvent.click(screen.getByText('new'));
    fireEvent.click(screen.getByText('send'));
    expect(chatIdOf(sendMessage, 2)).not.toBe(first);
  });
});
