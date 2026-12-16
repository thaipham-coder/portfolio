import type { ReactNode } from 'react';
import type { Post } from '@thaipham-coder/blog';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import { AgentConsole } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import { SessionsList } from '@/components/sidebar';
import type { ChatLike } from '@/components/agent/types';
import { profile } from '@/data/profile';

const posts: Post[] = [];
const onOpenBooking = vi.fn();

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderInSidebar(node: ReactNode) {
  return render(<SidebarProvider>{node}</SidebarProvider>);
}

function provider(chat: ChatLike, children: ReactNode) {
  return (
    <AgentConsoleProvider chat={chat} profile={profile} posts={posts} onOpenBooking={onOpenBooking}>
      {children}
    </AgentConsoleProvider>
  );
}

function fakeChat(overrides: Partial<ChatLike> = {}): ChatLike {
  return {
    messages: [],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
    stop: vi.fn(),
    ...overrides,
  };
}

function send(text: string) {
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: text } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
}

it('gửi tin đầu tiên tạo session với title từ câu hỏi', async () => {
  renderInSidebar(provider(fakeChat(), <><AgentConsole /><SessionsList /></>));
  act(() => send('Xin chào'));
  expect(await screen.findByText('Xin chào')).toBeTruthy();
});

it('New chat dừng stream và xóa messages hiện tại', () => {
  const chat = fakeChat();
  renderInSidebar(provider(chat, <><AgentConsole /><SessionsList /></>));
  act(() => send('Xin chào'));
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  expect(chat.stop).toHaveBeenCalled();
  expect(chat.setMessages).toHaveBeenCalledWith([]);
});

it('chọn session cũ dừng stream và khôi phục qua setMessages', () => {
  const chat = fakeChat();
  renderInSidebar(provider(chat, <><AgentConsole /><SessionsList /></>));
  act(() => send('Câu một'));
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  vi.mocked(chat.setMessages).mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(chat.stop).toHaveBeenCalled();
  expect(chat.setMessages).toHaveBeenCalled();
});

it('nút Dừng gọi chat.stop khi đang trả lời', () => {
  const chat = fakeChat({ status: 'streaming' });
  renderInSidebar(provider(chat, <AgentConsole />));
  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
  expect(chat.stop).toHaveBeenCalled();
});

it('chọn session khác khi đang stream thì dừng stream trước', () => {
  const chat = fakeChat({ status: 'streaming' });
  renderInSidebar(provider(chat, <><AgentConsole /><SessionsList /></>));
  act(() => send('Câu một'));
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(chat.stop).toHaveBeenCalled();
});

it('chuyển session khôi phục cả thread: log cũ biến mất, log đã lưu hiện lại', async () => {
  const chat = fakeChat();
  renderInSidebar(provider(chat, <><AgentConsole /><SessionsList /></>));

  act(() => send('Câu một'));
  act(() => send('/help'));
  expect(await screen.findByText(/\/clear/)).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  act(() => send('Câu hai'));
  act(() => send('/go blog'));
  expect(await screen.findByText(/Lệnh không hợp lệ/)).toBeTruthy();
  expect(screen.getByText('/go blog')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(screen.queryByText('/go blog')).toBeNull();
  expect(screen.getByText('/help')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Câu hai' }));
  expect(screen.queryByText('/help')).toBeNull();
  expect(screen.getByText('/go blog')).toBeTruthy();
});

it('/clear giữ session nhưng xóa messages của nó', () => {
  const chat = fakeChat();
  renderInSidebar(provider(chat, <><AgentConsole /><SessionsList /></>));
  act(() => send('Câu một'));
  act(() => send('/clear'));
  expect(screen.getByRole('button', { name: 'Câu một' })).toBeTruthy();
  expect(chat.setMessages).toHaveBeenLastCalledWith([]);
});
