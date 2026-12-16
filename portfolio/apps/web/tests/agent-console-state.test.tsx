import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AgentConsole } from '@/components/agent-console';
import {
  AUTO_SEND_CAP,
  AUTO_SEND_CLOSING,
  AgentConsoleProvider,
} from '@/components/agent/use-agent-console';
import type { AgentLike, ChatLike, ChatMessageLike } from '@/components/agent/types';

const useChatMock = vi.hoisted(() => vi.fn());

vi.mock('@ai-sdk/react', () => ({ useChat: useChatMock }));

afterEach(cleanup);

function fakeChat(overrides: Partial<ChatLike> = {}): ChatLike {
  return {
    messages: [],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
    addToolApprovalResponse: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
    ...overrides,
  };
}

beforeEach(() => {
  useChatMock.mockReset();
  useChatMock.mockReturnValue(fakeChat());
});

/** Options the console passed to `useChat` on its latest render. */
function lastUseChatOptions() {
  const call = useChatMock.mock.calls.at(-1);
  if (!call) throw new Error('useChat chưa được gọi');
  return call[0] as {
    onToolCall: (arg: {
      toolCall: { toolName: string; toolCallId: string; input: unknown };
    }) => void;
    sendAutomaticallyWhen: (arg: { messages: ChatMessageLike[] }) => boolean;
  };
}

function consoleTree(chat: ChatLike, agent?: AgentLike) {
  return (
    <AgentConsoleProvider agent={agent} chat={chat}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
}

it('thread giữ nguyên khi console unmount rồi mount lại (đổi mode)', async () => {
  const chat = fakeChat();
  const { rerender } = render(
    <AgentConsoleProvider chat={chat}>
      <AgentConsole />
    </AgentConsoleProvider>,
  );
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: '/help' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();

  rerender(<AgentConsoleProvider chat={chat}><span>Trang</span></AgentConsoleProvider>);
  rerender(<AgentConsoleProvider chat={chat}><AgentConsole /></AgentConsoleProvider>);
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();
});

it('một lượt ba tool call: settle đủ ba rồi mới cho auto-send', async () => {
  const resolvers: Array<(value: unknown) => void> = [];
  const agentAct = vi.fn(
    () =>
      new Promise<unknown>((resolve) => {
        resolvers.push(resolve);
      }),
  );
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  const addToolOutput = vi.fn();
  const toolParts = [1, 2, 3].map((n) => ({
    type: 'tool-book_submit',
    toolCallId: `call-${n}`,
    state: 'input-available',
  }));
  const chat = fakeChat({
    addToolOutput,
    messages: [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Đặt lịch' }] },
      { id: 'a1', role: 'assistant', parts: toolParts },
    ],
  });
  const { rerender } = render(consoleTree(chat, agent));

  // Booking tools only run in a session the person has confirmed, so open one
  // and accept a review before delivering the three calls.
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: 'Đặt lịch' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  const review = { date: '2026-12-20', time: '09:30', name: 'Nguyễn An', email: 'an@example.com' };
  const reviewMessage: ChatMessageLike = {
    id: 'review-message',
    role: 'assistant',
    parts: [
      { type: 'tool-book_review', toolCallId: 'review-1', state: 'input-available', input: review },
    ],
  };
  rerender(consoleTree({ ...chat, messages: [...chat.messages, reviewMessage] }, agent));
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_review', toolCallId: 'review-1', input: review },
    });
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Đồng ý' }));
  addToolOutput.mockClear();

  const options = lastUseChatOptions();

  act(() => {
    for (const n of [1, 2, 3]) {
      options.onToolCall({
        toolCall: { toolName: 'book_submit', toolCallId: `call-${n}`, input: {} },
      });
    }
  });
  await waitFor(() => expect(agentAct).toHaveBeenCalledTimes(3));

  // What the SDK holds once every call has an output.
  const settled: ChatMessageLike[] = [
    { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Đặt lịch' }] },
    {
      id: 'a1',
      role: 'assistant',
      parts: toolParts.map((toolPart) => ({ ...toolPart, state: 'output-available' })),
    },
  ];

  await act(async () => resolvers[0]({ ok: true }));
  expect(addToolOutput).toHaveBeenCalledTimes(1);
  expect(options.sendAutomaticallyWhen({ messages: settled })).toBe(false);

  await act(async () => resolvers[1]({ ok: true }));
  expect(addToolOutput).toHaveBeenCalledTimes(2);
  expect(options.sendAutomaticallyWhen({ messages: settled })).toBe(false);

  await act(async () => resolvers[2]({ ok: true }));
  expect(addToolOutput).toHaveBeenCalledTimes(3);
  expect(new Set(addToolOutput.mock.calls.map(([options]) => options.toolCallId))).toEqual(
    new Set(['call-1', 'call-2', 'call-3']),
  );
  expect(options.sendAutomaticallyWhen({ messages: settled })).toBe(true);
});

it('không có session: book_submit bị drop, không chạy agent (fail closed)', async () => {
  const agentAct = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  const addToolOutput = vi.fn();
  const chat = fakeChat({
    addToolOutput,
    messages: [
      {
        id: 'a1',
        role: 'assistant',
        parts: [{ type: 'tool-book_submit', toolCallId: 'call-1', state: 'input-available' }],
      },
    ],
  });
  render(consoleTree(chat, agent));

  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} },
    });
  });

  await waitFor(() => expect(addToolOutput).toHaveBeenCalledTimes(1));
  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'book_submit',
    toolCallId: 'call-1',
    output: {
      summary: 'Mình chưa bắt đầu đặt lịch vì bạn chưa xác nhận thông tin.',
      confirmed: false,
    },
  });
  expect(agentAct).not.toHaveBeenCalled();
});

it('call bị từ chối: settle output-error đúng một lần, không lặp khi re-render', async () => {
  const addToolOutput = vi.fn();
  const chat = fakeChat({
    addToolOutput,
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        parts: [
          {
            type: 'tool-book_submit',
            toolCallId: 'call-1',
            state: 'approval-responded',
            approval: { id: 'a1', approved: false },
          },
        ],
      },
    ],
  });
  const { rerender } = render(consoleTree(chat));

  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} },
    });
  });

  await waitFor(() => expect(addToolOutput).toHaveBeenCalledTimes(1));
  expect(addToolOutput).toHaveBeenCalledWith(
    expect.objectContaining({ toolCallId: 'call-1', state: 'output-error' }),
  );

  rerender(consoleTree(chat));
  expect(addToolOutput).toHaveBeenCalledTimes(1);
});

it('stop() settle call đang chờ thành dropped và dọn pending', () => {
  const addToolOutput = vi.fn();
  const stop = vi.fn();
  const chat = fakeChat({
    addToolOutput,
    stop,
    status: 'streaming',
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        parts: [{ type: 'tool-query', toolCallId: 'call-1', state: 'input-available' }],
      },
    ],
  });
  render(consoleTree(chat));

  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'query', toolCallId: 'call-1', input: { text: 'x' } },
    });
  });
  // Stream còn chạy: call đang chờ, chưa settle.
  expect(addToolOutput).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));

  expect(stop).toHaveBeenCalledTimes(1);
  expect(addToolOutput).toHaveBeenCalledTimes(1);
  expect(addToolOutput).toHaveBeenCalledWith(
    expect.objectContaining({ toolCallId: 'call-1', state: 'output-error' }),
  );

  // Pending đã rỗng: lượt đủ kết quả được phép auto-send.
  const settled: ChatMessageLike[] = [
    {
      id: 'm1',
      role: 'assistant',
      parts: [{ type: 'tool-query', toolCallId: 'call-1', state: 'output-error' }],
    },
  ];
  expect(lastUseChatOptions().sendAutomaticallyWhen({ messages: settled })).toBe(true);
});

it('chạm cap: thêm câu chốt tiếng Việt khi lượt cuối không có text assistant', async () => {
  const setMessages = vi.fn();
  const chat = fakeChat({
    setMessages,
    messages: [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Kiểm tra giúp mình' }] },
      {
        id: 'a1',
        role: 'assistant',
        parts: [{ type: 'tool-query', toolCallId: 'call-1', state: 'output-available' }],
      },
    ],
  });
  const { rerender } = render(consoleTree(chat));
  const options = lastUseChatOptions();
  const messages = chat.messages as ChatMessageLike[];

  for (let sent = 0; sent < AUTO_SEND_CAP; sent += 1) {
    expect(options.sendAutomaticallyWhen({ messages })).toBe(true);
  }
  expect(options.sendAutomaticallyWhen({ messages })).toBe(false);
  expect(setMessages).toHaveBeenCalledTimes(1);

  const appended = setMessages.mock.calls[0][0] as ChatMessageLike[];
  expect(appended.at(-1)?.role).toBe('assistant');
  expect(appended.at(-1)?.parts).toEqual([{ type: 'text', text: AUTO_SEND_CLOSING }]);

  // The real SDK applies setMessages; the thread then shows the note.
  rerender(consoleTree({ ...chat, messages: appended }));
  expect(await screen.findByText(AUTO_SEND_CLOSING)).toBeTruthy();
});
