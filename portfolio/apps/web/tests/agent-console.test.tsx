import type { ReactElement } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AgentConsole, type AgentLike, type ChatLike, type ChatMessageLike } from '@/components/agent-console';
import { STARTER_PROMPTS } from '@/components/agent/starter-prompts';
import { AgentConsoleProvider, handleToolCall } from '@/components/agent/use-agent-console';
import { profile } from '@/data/profile';

const useChatMock = vi.hoisted(() => vi.fn());

vi.mock('@ai-sdk/react', () => ({ useChat: useChatMock }));

afterEach(cleanup);

function renderConsole(
  ui: ReactElement,
  props: { agent?: AgentLike; chat?: ChatLike } = {},
) {
  return render(<AgentConsoleProvider {...props}>{ui}</AgentConsoleProvider>);
}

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

// The console's prompt is a native textarea, so firing `change` drives it
// exactly as typing does.
function submit(value: string) {
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
}

/** The booking details the review helper below confirms. */
const REVIEW_FIELDS = {
  date: '2026-12-20',
  time: '09:30',
  name: 'Nguyễn An',
  email: 'an@example.com',
};

/**
 * Opens a session, shows a booking review and accepts it, so `book` and
 * `book_submit` calls are allowed to run. Clears the review's own output from
 * `addToolOutput` so later assertions only see the calls under test.
 */
async function confirmBookingSession({
  rerender,
  tree,
  chat,
  addToolOutput,
}: {
  rerender: (ui: ReactElement) => void;
  tree: (chat: ChatLike) => ReactElement;
  chat: ChatLike;
  addToolOutput?: { mockClear(): void };
}) {
  submit('Đặt lịch giúp mình');

  const reviewMessage: ChatMessageLike = {
    id: 'review-message',
    role: 'assistant',
    parts: [
      {
        type: 'tool-book_review',
        toolCallId: 'review-1',
        state: 'input-available',
        input: REVIEW_FIELDS,
      },
    ],
  };
  rerender(tree({ ...chat, messages: [...chat.messages, reviewMessage] }));
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_review', toolCallId: 'review-1', input: REVIEW_FIELDS },
    });
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Đồng ý' }));
  addToolOutput?.mockClear();
}

it('/snapshot hiển thị JSON từ agent', async () => {
  const agent = { snapshot: () => [{ ref: 'c1', component: 'theme' }], query: vi.fn(), act: vi.fn() };
  renderConsole(<AgentConsole />, { agent });
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
});

it('/act book submit hiển thị lỗi khi bị từ chối, không treo', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn(async () => ({ ok: false, error: { step: 0, message: 'Refused' } })) };
  renderConsole(<AgentConsole />, { agent });
  submit('/act book submit');
  expect(await screen.findByText(/Refused/)).toBeTruthy();
});

it('/query gọi agent.query với nội dung sau lệnh', async () => {
  const query = vi.fn(async () => [{ ref: 'q1', component: 'select' }]);
  const agent = { snapshot: () => [], query, act: vi.fn() };
  renderConsole(<AgentConsole />, { agent });
  submit('/query giao diện');
  expect(await screen.findByText(/q1/)).toBeTruthy();
  expect(query).toHaveBeenCalledWith({ text: 'giao diện' });
});

it('/help in danh sách lệnh và /clear xóa log', async () => {
  const agent = { snapshot: () => [{ ref: 'c1' }], query: vi.fn(), act: vi.fn() };
  renderConsole(<AgentConsole />, { agent });
  submit('/help');
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
  submit('/clear');
  expect(screen.queryByText(/c1/)).toBeNull();
});

it('/help hiện nội dung trợ giúp đúng một lần, không còn nhãn stage', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn() };
  renderConsole(<AgentConsole />, { agent });

  submit('/help');
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();

  expect(screen.getAllByText(/\/snapshot/)).toHaveLength(1);
  expect(screen.queryByText('Đang chuẩn bị nội dung')).toBeNull();
  expect(screen.queryByText('Đang dựng giao diện')).toBeNull();
  // The old TaskLine rendered a 'Hoàn tất' stage row for /help; the command
  // turn now shows only the help detail.
  expect(screen.queryByText('Hoàn tất')).toBeNull();
});

it('/clear xóa cả tin model và log lệnh', async () => {
  const chat = fakeChat({ messages: [{ id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Cũ từ model' }] }] });
  const agent = { snapshot: () => [{ ref: 'c1' }], query: vi.fn(), act: vi.fn() };
  renderConsole(<AgentConsole />, { agent, chat });
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
  submit('/clear');
  expect(screen.queryByText(/c1/)).toBeNull();
  expect(screen.queryByText('Cũ từ model')).toBeNull();
  expect(chat.setMessages).toHaveBeenCalledWith([]);
});

it('/clear xóa tool call đang chờ để auto-send không bị chặn mãi', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn(async () => ({ ok: true })) };
  const chat = fakeChat();
  const tree = (next: ChatLike) => (
    <AgentConsoleProvider agent={agent} chat={next}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
  const { rerender } = render(tree(chat));
  submit('Đặt lịch giúp mình');

  const reviewMessage: ChatMessageLike = {
    id: 'a1',
    role: 'assistant',
    parts: [
      {
        type: 'tool-book_review',
        toolCallId: 'review-1',
        state: 'input-available',
        input: REVIEW_FIELDS,
      },
    ],
  };
  rerender(tree({ ...chat, messages: [reviewMessage] }));
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_review', toolCallId: 'review-1', input: REVIEW_FIELDS },
    });
  });
  // The card is open, so its call stays pending.
  expect(await screen.findByRole('button', { name: 'Đồng ý' })).toBeTruthy();

  const completeTurn: ChatMessageLike[] = [
    {
      id: 'a2',
      role: 'assistant',
      parts: [{ type: 'tool-theme', toolCallId: 'theme-1', state: 'output-available' }],
    },
  ];
  expect(lastUseChatOptions().sendAutomaticallyWhen({ messages: completeTurn })).toBe(false);

  submit('/clear');

  // The pending call is gone with its messages: the next turn may auto-send.
  expect(lastUseChatOptions().sendAutomaticallyWhen({ messages: completeTurn })).toBe(true);
});

it('lệnh gõ tay đứng sau tin model trong cùng thread', async () => {
  const chat = fakeChat({ messages: [{ id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Trước' }] }] });
  renderConsole(<AgentConsole />, {
    agent: { snapshot: () => [{ ref: 'c1' }], query: vi.fn(), act: vi.fn() },
    chat,
  });
  submit('/snapshot');
  const before = await screen.findByText('Trước');
  const command = await screen.findByText('/snapshot');
  expect(before.compareDocumentPosition(command) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it('chỉ turn của người là scroll anchor: tin user và lệnh gõ tay, không phải tin assistant', async () => {
  const chat = fakeChat({
    messages: [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Hỏi' }] },
      { id: 'a1', role: 'assistant', parts: [{ type: 'text', text: 'Đáp' }] },
    ],
  });
  renderConsole(<AgentConsole />, { chat });
  submit('/help');
  await screen.findByText('/help');

  const anchors = Array.from(
    document.querySelectorAll('[data-slot="message-scroller-item"]'),
    (item) => item.getAttribute('data-scroll-anchor'),
  );
  expect(anchors).toEqual(['true', 'false', 'true']);
});

it('inline thread rỗng hiện welcome với starter prompts, vẫn có prompt input', () => {
  renderConsole(<AgentConsole />);
  expect(screen.getByText('Xin chào, mình là agent của Hồng Thái.')).toBeTruthy();
  for (const prompt of STARTER_PROMPTS) {
    expect(screen.getByRole('button', { name: prompt.label })).toBeTruthy();
  }
  expect(screen.getByLabelText('Lệnh')).toBeTruthy();
});

it('empty state chỉ có một ô nhập', () => {
  renderConsole(<AgentConsole />, { chat: fakeChat() });
  expect(screen.getAllByRole('form', { name: 'Console lệnh' })).toHaveLength(1);
});

it('sau lần gửi đầu tiên, ô nhập Lệnh được focus lại', async () => {
  renderConsole(<AgentConsole />, {
    agent: { snapshot: () => [], query: vi.fn(), act: vi.fn() },
  });
  expect(document.activeElement).not.toBe(screen.getByLabelText('Lệnh'));

  submit('/snapshot');

  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Lệnh')));
});

it('phím / focus ô nhập khi focus đang ở ngoài vùng soạn thảo', async () => {
  renderConsole(<AgentConsole />, { chat: fakeChat() });

  fireEvent.keyDown(document.body, { key: '/' });

  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByLabelText('Lệnh')),
  );
});

it('phím / trong ô nhập không bị chặn', () => {
  renderConsole(<AgentConsole />, { chat: fakeChat() });
  const textarea = screen.getByLabelText('Lệnh');
  textarea.focus();

  // `true` means the event was not default-prevented: the character still types.
  expect(fireEvent.keyDown(textarea, { key: '/' })).toBe(true);
  expect(document.activeElement).toBe(textarea);
});

it('status của model hiện trong thread, không dưới khung nhập', () => {
  const chat = fakeChat({
    messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Xin chào' }] }],
    status: 'submitted',
  });
  renderConsole(<AgentConsole />, { chat });
  const form = screen.getByRole('form', { name: 'Console lệnh' });
  expect(form.textContent).not.toContain('Đang suy nghĩ');
  expect(screen.getByRole('status').textContent).toContain('Đang suy nghĩ');
});

it('thread rỗng ở trạng thái chờ vẫn hiện welcome', () => {
  const chat = fakeChat({ status: 'submitted' });
  renderConsole(<AgentConsole />, { chat });
  expect(screen.getByLabelText('Lệnh')).toBeTruthy();
  expect(screen.queryByRole('status')).toBeNull();
});

it('bấm starter prompt gửi luôn câu đó cho model', () => {
  const sendMessage = vi.fn();
  renderConsole(<AgentConsole />, { chat: fakeChat({ sendMessage }) });
  fireEvent.click(screen.getByRole('button', { name: STARTER_PROMPTS[0].label }));
  expect(sendMessage).toHaveBeenCalledWith({ text: STARTER_PROMPTS[0].label });
});

it('tool đã chạy hiện đúng một dòng trace với summary và chip follow-up gửi câu gợi ý cho model', () => {
  const sendMessage = vi.fn();
  const chat = fakeChat({
    sendMessage,
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        parts: [
          {
            type: 'tool-filter',
            toolName: 'filter',
            state: 'output-available',
            input: { tag: 'AI' },
            output: { summary: 'Đã lọc dự án' },
          },
        ],
      },
    ],
  });
  const { container } = renderConsole(<AgentConsole />, { chat });

  // ToolLine is the only row for a tool: its summary shows, no card does.
  expect(screen.getByText('Đã lọc dự án')).toBeTruthy();
  expect(container.querySelectorAll('[data-slot="trace"]')).toHaveLength(1);
  expect(container.querySelector('[data-slot="card"]')).toBeNull();

  // The chip is the suggested next message.
  fireEvent.click(screen.getByRole('button', { name: 'Bỏ lọc dự án' }));
  expect(sendMessage).toHaveBeenCalledWith({ text: 'Bỏ lọc dự án' });
});

it('onToolCall không tạo turn lệnh cmd trong thread', async () => {
  const agentAct = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  const addToolOutput = vi.fn();
  useChatMock.mockReturnValue(fakeChat({ addToolOutput }));

  renderConsole(<AgentConsole />, { agent });

  await act(async () => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'theme', toolCallId: 'call-1', input: { value: 'dark' } },
    });
  });

  await waitFor(() => expect(addToolOutput).toHaveBeenCalled());
  // The tool part is the only trace of the call; no typed-command turn is added.
  expect(screen.queryByText('theme')).toBeNull();
});

it('text assistant đang streaming chỉ hiện sau nhịp thinking', async () => {
  const chat = fakeChat({
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        parts: [{ type: 'text', text: 'Đang trả lời', state: 'streaming' }],
      },
    ],
  });
  renderConsole(<AgentConsole />, { chat });
  expect(screen.getByText('Đang suy nghĩ…')).toBeTruthy();
  expect(screen.queryByText('Đang trả lời')).toBeNull();
  expect(await screen.findByText('Đang trả lời', undefined, { timeout: 3000 })).toBeTruthy();
});

it('lệnh sai cú pháp hiển thị lỗi parse', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn() };
  renderConsole(<AgentConsole />, { agent });
  submit('/không phải lệnh');
  expect(await screen.findByText(/Lệnh không hợp lệ/)).toBeTruthy();
});

it('tin nhắn không phải lệnh được gửi cho model', () => {
  const sendMessage = vi.fn();
  useChatMock.mockReturnValue(fakeChat({ sendMessage }));

  renderConsole(<AgentConsole />);
  submit('xin chào model');

  expect(sendMessage).toHaveBeenCalledWith({ text: 'xin chào model' });
});

it('hiển thị text assistant trong thread', () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn() };
  const chat = fakeChat({
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        parts: [
          { type: 'text', text: 'Xin chào từ model' },
          {
            type: 'tool-snapshot',
            toolCallId: 'call-1',
            state: 'output-available',
            input: {},
            output: [],
          },
        ],
      },
    ],
  });

  renderConsole(<AgentConsole />, { agent, chat });

  expect(screen.getByText('Xin chào từ model')).toBeTruthy();
  expect(screen.getByText('Hoàn tất')).toBeTruthy();
});

it('tin nhắn user render trong Bubble', () => {
  const chat = fakeChat({
    messages: [{ id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Hỏi model' }] }],
  });

  renderConsole(<AgentConsole />, { chat });

  const content = screen.getByText('Hỏi model');
  expect(content.getAttribute('data-slot')).toBe('bubble-content');
  expect(content.closest('[data-slot="bubble"]')).toBeTruthy();
});

it('onToolCall chạy book_submit qua agent rồi mới trả output cho chat', async () => {
  let resolveAct: (value: unknown) => void = () => {};
  const agentAct = vi.fn(
    () =>
      new Promise((resolve) => {
        resolveAct = resolve;
      }),
  );
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  const addToolOutput = vi.fn();
  const chat = fakeChat({ addToolOutput });
  const tree = (next: ChatLike) => (
    <AgentConsoleProvider agent={agent} chat={next}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
  const { rerender } = render(tree(chat));
  await confirmBookingSession({ rerender, tree, chat, addToolOutput });

  act(() => {
    lastUseChatOptions().onToolCall({ toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} } });
  });

  expect(agentAct).toHaveBeenCalledWith({ steps: [{ ref: 'booking-submit', action: 'submit' }] });
  expect(addToolOutput).not.toHaveBeenCalled();

  await act(async () => {
    resolveAct({ ok: true });
  });

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'book_submit',
    toolCallId: 'call-1',
    output: { summary: expect.any(String) },
  });
});

it('onToolCall trả output-error khi agent từ chối', async () => {
  const agentAct = vi.fn(async () => ({ ok: false, error: { step: 0, message: 'Refused' } }));
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  const addToolOutput = vi.fn();
  const chat = fakeChat({ addToolOutput });
  const tree = (next: ChatLike) => (
    <AgentConsoleProvider agent={agent} chat={next}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
  const { rerender } = render(tree(chat));
  await confirmBookingSession({ rerender, tree, chat, addToolOutput });

  await act(async () => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'call-2', input: {} },
    });
  });

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'book_submit',
    toolCallId: 'call-2',
    state: 'output-error',
    errorText: expect.stringContaining('Refused'),
  });
});

it('handleToolCall trả output dạng summary kèm payload', async () => {
  const addToolOutput = vi.fn();

  await handleToolCall({
    toolCall: { toolName: 'theme', toolCallId: 'call-3', input: { value: 'dark' } },
    run: async () => ({ status: 'ok', detail: 'Xong', payload: { projects: ['a'] } }),
    addToolOutput,
  });

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'theme',
    toolCallId: 'call-3',
    output: { summary: 'Xong', projects: ['a'] },
  });
});

it('handleToolCall gắn các dự án khớp tag vào output của filter', async () => {
  const addToolOutput = vi.fn();

  await handleToolCall({
    toolCall: { toolName: 'filter', toolCallId: 'call-4', input: { tag: 'SEO' } },
    run: async () => ({ status: 'ok', detail: 'Đã lọc' }),
    addToolOutput,
  });

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'filter',
    toolCallId: 'call-4',
    output: {
      summary: 'Đã lọc',
      projects: profile.projects
        .filter((project) => project.tags.includes('SEO'))
        .map(({ title, tags, slug }) => ({ title, tags, slug })),
    },
  });
});

it('không đọc id của useChat khi dựng adapter chat', () => {
  // `useChat` trả `id` bằng getter sinh id ngẫu nhiên; đọc nó lúc prerender làm
  // Next báo lỗi "unstable value Math.random()". Adapter chỉ được lấy đúng các
  // field mà console dùng.
  useChatMock.mockReturnValue({
    ...fakeChat(),
    get id(): string {
      throw new Error('không được đọc id');
    },
  });

  renderConsole(<AgentConsole />);
});

/** A chat whose last assistant message holds one tool part in `state`. */
function chatWithToolPart(
  state: string,
  approval: { id?: string; approved?: boolean } | undefined,
  overrides: Partial<ChatLike> = {},
): ChatLike {
  return fakeChat({
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        parts: [{ type: 'tool-book_submit', toolCallId: 'call-1', state, approval }],
      },
    ],
    ...overrides,
  });
}

it('onToolCall chờ native approval rồi mới chạy tool', async () => {
  const agentAct = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  const addToolOutput = vi.fn();
  useChatMock.mockReturnValue(fakeChat());

  const chat = (state: string, approval: { id?: string; approved?: boolean }, status: string) =>
    chatWithToolPart(state, approval, { addToolOutput, status });
  const tree = (next: ChatLike) => (
    <AgentConsoleProvider agent={agent} chat={next}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
  const initial = chat('approval-requested', { id: 'appr-1' }, 'streaming');
  const { rerender } = render(tree(initial));
  await confirmBookingSession({ rerender, tree, chat: initial, addToolOutput });

  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} },
    });
  });
  // An approval request for this call can still arrive: nothing runs yet.
  expect(agentAct).not.toHaveBeenCalled();

  await act(async () => {
    rerender(tree(chat('approval-responded', { id: 'appr-1', approved: true }, 'ready')));
  });

  expect(agentAct).toHaveBeenCalledTimes(1);
  await waitFor(() =>
    expect(addToolOutput).toHaveBeenCalledWith({
      tool: 'book_submit',
      toolCallId: 'call-1',
      output: { summary: expect.any(String) },
    }),
  );
});

it('onToolCall bỏ tool khi native approval bị từ chối', async () => {
  const agentAct = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  useChatMock.mockReturnValue(fakeChat());

  const tree = (chat: ChatLike) => (
    <AgentConsoleProvider agent={agent} chat={chat}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
  const initial = chatWithToolPart('approval-requested', { id: 'appr-1' }, { status: 'streaming' });
  const { rerender } = render(tree(initial));
  await confirmBookingSession({ rerender, tree, chat: initial });

  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} },
    });
  });

  await act(async () => {
    rerender(tree(chatWithToolPart('approval-responded', { id: 'appr-1', approved: false })));
  });

  expect(agentAct).not.toHaveBeenCalled();
});

it('onToolCall chạy tool khi stream kết thúc mà không có approval', async () => {
  const agentAct = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  useChatMock.mockReturnValue(fakeChat());

  const tree = (chat: ChatLike) => (
    <AgentConsoleProvider agent={agent} chat={chat}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
  const initial = chatWithToolPart('input-available', undefined, { status: 'streaming' });
  const { rerender } = render(tree(initial));
  await confirmBookingSession({ rerender, tree, chat: initial });

  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} },
    });
  });
  expect(agentAct).not.toHaveBeenCalled();

  await act(async () => {
    rerender(tree(chatWithToolPart('input-available', undefined, { status: 'ready' })));
  });

  expect(agentAct).toHaveBeenCalledTimes(1);
});

it('sendAutomaticallyWhen chờ tool output sau approval đã duyệt, gửi ngay khi bị từ chối', () => {
  renderConsole(<AgentConsole />);
  const options = lastUseChatOptions();
  const messages = (state: string, approved: boolean): ChatMessageLike[] => [
    {
      id: 'm1',
      role: 'assistant',
      parts: [{ type: 'tool-book_submit', toolCallId: 'call-1', state, approval: { id: 'a1', approved } }],
    },
  ];

  // Approved but not run yet: sending now would ask the model about a call
  // with no result.
  expect(options.sendAutomaticallyWhen({ messages: messages('approval-responded', true) })).toBe(false);
  // A denial is final.
  expect(options.sendAutomaticallyWhen({ messages: messages('approval-responded', false) })).toBe(true);
  // The tool output is in: the normal completion rule sends.
  expect(options.sendAutomaticallyWhen({ messages: messages('output-available', true) })).toBe(true);
});

it.each(['book', 'book_submit'] as const)(
  'chưa xác nhận (false hoặc không có session): %s bị chặn với lời nhắn và không chạy agent bridge',
  async (toolName) => {
    for (const bookingConfirmed of [false, undefined]) {
      const addToolOutput = vi.fn();
      const run = vi.fn(async () => ({ status: 'ok' as const, detail: 'Xong' }));

      await handleToolCall({
        toolCall: {
          toolName,
          toolCallId: 'call-1',
          input: toolName === 'book' ? { action: 'date', value: '2026-12-20' } : {},
        },
        run,
        addToolOutput,
        bookingConfirmed,
      });

      expect(run).not.toHaveBeenCalled();
      expect(addToolOutput).toHaveBeenCalledWith({
        tool: toolName,
        toolCallId: 'call-1',
        output: {
          summary: 'Mình chưa bắt đầu đặt lịch vì bạn chưa xác nhận thông tin.',
          confirmed: false,
        },
      });
    }
  },
);

it('đã xác nhận: book_submit chạy qua agent bridge', async () => {
  const addToolOutput = vi.fn();
  const run = vi.fn(async () => ({ status: 'ok' as const, detail: 'Xong' }));

  await handleToolCall({
    toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} },
    run,
    addToolOutput,
    bookingConfirmed: true,
  });

  expect(run).toHaveBeenCalledWith('book_submit', {
    kind: 'act',
    steps: [{ ref: 'booking-submit', action: 'submit' }],
  });
  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'book_submit',
    toolCallId: 'call-1',
    output: { summary: 'Xong' },
  });
});

it('thẻ xem lại: Đồng ý xác nhận session, trả output và mở khóa book_submit', async () => {
  const agentAct = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  const addToolOutput = vi.fn();
  const sendMessage = vi.fn();
  let chat = fakeChat({ addToolOutput, sendMessage });
  const tree = (next: ChatLike) => (
    <AgentConsoleProvider agent={agent} chat={next}>
      <AgentConsole />
    </AgentConsoleProvider>
  );
  const { rerender } = render(tree(chat));

  // The first message opens the session.
  submit('Đặt lịch giúp mình');

  const review = {
    date: '2026-12-20',
    time: '09:30',
    name: 'Nguyễn An',
    email: 'an@example.com',
  };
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
            input: review,
          },
        ],
      },
    ],
  };
  rerender(tree(chat));
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_review', toolCallId: 'review-1', input: review },
    });
  });

  // The card shows the fields and the call stays open until the person decides.
  expect(await screen.findByText(review.email)).toBeTruthy();
  expect(addToolOutput).not.toHaveBeenCalled();
  expect(agentAct).not.toHaveBeenCalled();

  sendMessage.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Đồng ý' }));

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'book_review',
    toolCallId: 'review-1',
    output: expect.objectContaining({ confirmed: true }),
  });
  // The SDK's automatic follow-up carries the confirmed output to the model:
  // the console sends no message of its own.
  expect(sendMessage).not.toHaveBeenCalled();

  // The confirmed session lets the submit call reach the bridge.
  act(() => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} },
    });
  });
  await waitFor(() =>
    expect(agentAct).toHaveBeenCalledWith({
      steps: [{ ref: 'booking-submit', action: 'submit' }],
    }),
  );
});
