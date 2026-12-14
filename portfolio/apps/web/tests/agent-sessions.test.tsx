import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentConsole } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import { SessionsList } from '@/components/sidebar';
import type { ChatLike } from '@/components/agent/types';

afterEach(cleanup);

function fakeChat(overrides: Partial<ChatLike> = {}): ChatLike {
  return { messages: [], sendMessage: vi.fn(), addToolOutput: vi.fn(), setMessages: vi.fn(), status: 'ready', stop: vi.fn(), ...overrides };
}

function send(text: string) {
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: text } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
}

it('gửi tin đầu tiên tạo session với title từ câu hỏi', async () => {
  render(
    <AgentConsoleProvider chat={fakeChat()}>
      <AgentConsole variant="inline" /><SessionsList />
    </AgentConsoleProvider>,
  );
  act(() => send('Xin chào'));
  expect(await screen.findByText('Xin chào')).toBeTruthy();
});

it('New chat dừng stream và xóa messages hiện tại', () => {
  const chat = fakeChat();
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Xin chào'));
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  expect(chat.stop).toHaveBeenCalled();
  expect(chat.setMessages).toHaveBeenCalledWith([]);
});

it('chọn session cũ dừng stream và khôi phục qua setMessages', () => {
  const chat = fakeChat();
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  vi.mocked(chat.setMessages).mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(chat.stop).toHaveBeenCalled();
  expect(chat.setMessages).toHaveBeenCalled();
});

it('nút Dừng gọi chat.stop khi đang trả lời', () => {
  const chat = fakeChat({ status: 'streaming' });
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /></AgentConsoleProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
  expect(chat.stop).toHaveBeenCalled();
});

it('chọn session khác khi đang stream thì dừng stream trước', () => {
  const chat = fakeChat({ status: 'streaming' });
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(chat.stop).toHaveBeenCalled();
});

it('/clear giữ session nhưng xóa messages của nó', () => {
  const chat = fakeChat();
  render(<AgentConsoleProvider chat={chat}><AgentConsole variant="inline" /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  act(() => send('/clear'));
  expect(screen.getByRole('button', { name: 'Câu một' })).toBeTruthy();
  expect(chat.setMessages).toHaveBeenLastCalledWith([]);
});
