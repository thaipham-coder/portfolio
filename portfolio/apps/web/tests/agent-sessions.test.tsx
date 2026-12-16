import type { ReactNode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import { AgentConsole } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import { SessionsList } from '@/components/sidebar';
import type { ChatLike } from '@/components/agent/types';

const useChatMock = vi.hoisted(() => vi.fn());

vi.mock('@ai-sdk/react', () => ({ useChat: useChatMock }));

beforeEach(() => {
  useChatMock.mockReset();
  useChatMock.mockReturnValue(fakeChat());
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

function fakeChat(overrides: Partial<ChatLike> = {}): ChatLike {
  return {
    messages: [],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
    addToolApprovalResponse: vi.fn(),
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
  renderInSidebar(
    <AgentConsoleProvider chat={fakeChat()}>
      <AgentConsole /><SessionsList />
    </AgentConsoleProvider>,
  );
  act(() => send('Xin chào'));
  expect(await screen.findByText('Xin chào')).toBeTruthy();
});

it('New chat dừng stream và xóa messages hiện tại', () => {
  const chat = fakeChat();
  renderInSidebar(<AgentConsoleProvider chat={chat}><AgentConsole /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Xin chào'));
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  expect(chat.stop).toHaveBeenCalled();
  expect(chat.setMessages).toHaveBeenCalledWith([]);
});

it('chọn session cũ dừng stream và khôi phục qua setMessages', () => {
  const chat = fakeChat();
  renderInSidebar(<AgentConsoleProvider chat={chat}><AgentConsole /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  vi.mocked(chat.setMessages).mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(chat.stop).toHaveBeenCalled();
  expect(chat.setMessages).toHaveBeenCalled();
});

it('nút Dừng gọi chat.stop khi đang trả lời', () => {
  const chat = fakeChat({ status: 'streaming' });
  renderInSidebar(<AgentConsoleProvider chat={chat}><AgentConsole /></AgentConsoleProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
  expect(chat.stop).toHaveBeenCalled();
});

it('chọn session khác khi đang stream thì dừng stream trước', () => {
  const chat = fakeChat({ status: 'streaming' });
  renderInSidebar(<AgentConsoleProvider chat={chat}><AgentConsole /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(chat.stop).toHaveBeenCalled();
});

it('chuyển session khôi phục cả thread: log cũ biến mất, log đã lưu hiện lại', async () => {
  const agent = {
    snapshot: () => [{ ref: 'a1' }],
    query: vi.fn(),
    act: vi.fn(async () => ({ ok: true })),
  };
  const chat = fakeChat();
  renderInSidebar(
    <AgentConsoleProvider agent={agent} chat={chat}>
      <AgentConsole /><SessionsList />
    </AgentConsoleProvider>,
  );

  act(() => send('Câu một'));
  act(() => send('/snapshot'));
  expect(await screen.findByText(/a1/)).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  act(() => send('Câu hai'));
  act(() => send('/act theme dark'));
  expect(await screen.findByText(/"ok": true/)).toBeTruthy();
  expect(screen.getByText('/act theme dark')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  expect(screen.queryByText('/act theme dark')).toBeNull();
  expect(screen.getByText('/snapshot')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Câu hai' }));
  expect(screen.queryByText('/snapshot')).toBeNull();
  expect(screen.getByText('/act theme dark')).toBeTruthy();
});

it('/clear giữ session nhưng xóa messages của nó', () => {
  const chat = fakeChat();
  renderInSidebar(<AgentConsoleProvider chat={chat}><AgentConsole /><SessionsList /></AgentConsoleProvider>);
  act(() => send('Câu một'));
  act(() => send('/clear'));
  expect(screen.getByRole('button', { name: 'Câu một' })).toBeTruthy();
  expect(chat.setMessages).toHaveBeenLastCalledWith([]);
});

/** Options the console passed to `useChat` on its latest render. */
function lastUseChatOptions() {
  const call = useChatMock.mock.calls.at(-1);
  if (!call) throw new Error('useChat chưa được gọi');
  return call[0] as {
    onToolCall: (arg: {
      toolCall: { toolName: string; toolCallId: string; input: unknown };
    }) => void;
  };
}

const REVIEW = {
  date: '2026-12-20',
  time: '09:30',
  name: 'Nguyễn An',
  email: 'an@example.com',
};

it('bookingConfirmed thuộc từng session: chọn lại khôi phục, New chat và /clear reset', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn(async () => ({ ok: true })) };
  const addToolOutput = vi.fn();
  let chat = fakeChat({ addToolOutput });
  const tree = (next: ChatLike) => (
    <SidebarProvider>
      <AgentConsoleProvider agent={agent} chat={next}>
        <AgentConsole />
        <SessionsList />
      </AgentConsoleProvider>
    </SidebarProvider>
  );
  const { rerender } = render(tree(chat));

  // Session A: the model proposes a review and the person agrees.
  act(() => send('Câu một'));
  chat = {
    ...chat,
    messages: [
      {
        id: 'a1',
        role: 'assistant',
        parts: [
          {
            type: 'tool-book_review',
            toolCallId: 'review-1',
            state: 'input-available',
            input: REVIEW,
          },
        ],
      },
    ],
  };
  rerender(tree(chat));
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_review', toolCallId: 'review-1', input: REVIEW },
    });
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Đồng ý' }));

  // Session B is a new session: the flag starts false, so booking is dropped.
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  act(() => send('Câu hai'));
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'submit-b', input: {} },
    });
  });
  await waitFor(() =>
    expect(addToolOutput).toHaveBeenCalledWith(
      expect.objectContaining({
        toolCallId: 'submit-b',
        output: expect.objectContaining({ confirmed: false }),
      }),
    ),
  );
  expect(agent.act).not.toHaveBeenCalled();

  // Back in A the confirmation is restored: the same call runs.
  fireEvent.click(screen.getByRole('button', { name: 'Câu một' }));
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'submit-a', input: {} },
    });
  });
  await waitFor(() => expect(agent.act).toHaveBeenCalledTimes(1));

  // /clear throws the conversation away, including its confirmation.
  act(() => send('/clear'));
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'submit-c', input: {} },
    });
  });
  await waitFor(() =>
    expect(addToolOutput).toHaveBeenCalledWith(
      expect.objectContaining({
        toolCallId: 'submit-c',
        output: expect.objectContaining({ confirmed: false }),
      }),
    ),
  );
  expect(agent.act).toHaveBeenCalledTimes(1);
});
