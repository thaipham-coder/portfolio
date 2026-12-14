import type { ReactElement } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { stageFromToolPart, toolPartEvent } from '@/agent/model/tool-activity';
import { AgentConsole, type AgentLike, type ChatLike } from '@/components/agent-console';
import { STARTER_PROMPTS } from '@/components/agent/starter-prompts';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';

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
  };
}

// The console's prompt is a native textarea, so firing `change` drives it
// exactly as typing does.
function submit(value: string) {
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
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
  expect(screen.getByText(/\/go home/)).toBeTruthy();
  expect(screen.getByText(/\/open github/)).toBeTruthy();
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
  submit('/clear');
  expect(screen.queryByText(/c1/)).toBeNull();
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

it('tool đã chạy hiện card tóm tắt và chip follow-up gửi câu gợi ý cho model', () => {
  const sendMessage = vi.fn();
  const chat = fakeChat({
    sendMessage,
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        parts: [
          {
            type: 'tool-go',
            toolName: 'go',
            state: 'output-available',
            input: { destination: 'blog' },
            output: 'ok',
          },
        ],
      },
    ],
  });
  renderConsole(<AgentConsole />, { chat });

  // The card summarises the input; the chip is the suggested next message.
  expect(screen.getByText('blog')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Xem blog của bạn' }));
  expect(sendMessage).toHaveBeenCalledWith({ text: 'Xem blog của bạn' });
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

it('/go blog gửi bước navigate tới site-nav', async () => {
  const act = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act };
  renderConsole(<AgentConsole />, { agent });
  submit('/go blog');
  expect(await screen.findByText(/"ok": true/)).toBeTruthy();
  expect(act).toHaveBeenCalledWith({
    steps: [{ ref: 'Dieu huong trang', action: 'navigate', args: ['/blog'] }],
  });
});

it('/open github gửi bước openExternal tới site-nav', async () => {
  const act = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act };
  renderConsole(<AgentConsole />, { agent });
  submit('/open github');
  expect(await screen.findByText(/"ok": true/)).toBeTruthy();
  expect(act).toHaveBeenCalledWith({
    steps: [{ ref: 'Dieu huong trang', action: 'openExternal', args: ['github'] }],
  });
});

it('/go evil://x hiển thị lỗi parse và không gọi act', async () => {
  const act = vi.fn();
  const agent = { snapshot: () => [], query: vi.fn(), act };
  renderConsole(<AgentConsole />, { agent });
  submit('/go evil://x');
  expect(await screen.findByText(/Đích không hợp lệ/)).toBeTruthy();
  expect(act).not.toHaveBeenCalled();
});

it('tin nhắn không phải lệnh được gửi cho model', () => {
  const sendMessage = vi.fn();
  useChatMock.mockReturnValue(fakeChat({ sendMessage }));

  renderConsole(<AgentConsole />);
  submit('xin chào model');

  expect(sendMessage).toHaveBeenCalledWith({ text: 'xin chào model' });
});

it.each([
  ['input-streaming', 'preparing'],
  ['input-available', 'rendering'],
  ['output-available', 'done'],
  ['output-error', 'error'],
] as const)('stageFromToolPart ánh xạ %s thành %s', (state, stage) => {
  expect(stageFromToolPart({ state })).toBe(stage);
});

it('stageFromToolPart trả null cho state không có stage hoạt động', () => {
  expect(stageFromToolPart({ state: 'approval-requested' })).toBeNull();
  expect(stageFromToolPart({ state: 'output-denied' })).toBeNull();
  expect(stageFromToolPart({ state: 'state-tương-lai' })).toBeNull();
});

it('toolPartEvent gắn nhãn cho luồng duyệt', () => {
  expect(toolPartEvent({ state: 'approval-requested' }).label).toBe('Chờ xác nhận');
  expect(toolPartEvent({ state: 'approval-responded', approval: { approved: true } }).label).toBe(
    'Đã xác nhận',
  );
  expect(toolPartEvent({ state: 'approval-responded', approval: { approved: false } }).label).toBe(
    'Đã từ chối',
  );
  expect(toolPartEvent({ state: 'output-denied' }).label).toBe('Đã từ chối');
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
  useChatMock.mockReturnValue(fakeChat({ addToolOutput }));

  renderConsole(<AgentConsole />, { agent });
  const options = lastUseChatOptions();

  act(() => {
    options.onToolCall({ toolCall: { toolName: 'book_submit', toolCallId: 'call-1', input: {} } });
  });

  expect(agentAct).toHaveBeenCalledWith({ steps: [{ ref: 'booking-submit', action: 'submit' }] });
  expect(addToolOutput).not.toHaveBeenCalled();

  await act(async () => {
    resolveAct({ ok: true });
  });

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'book_submit',
    toolCallId: 'call-1',
    output: expect.any(String),
  });
});

it('onToolCall trả output-error khi agent từ chối', async () => {
  const agentAct = vi.fn(async () => ({ ok: false, error: { step: 0, message: 'Refused' } }));
  const agent = { snapshot: () => [], query: vi.fn(), act: agentAct };
  const addToolOutput = vi.fn();
  useChatMock.mockReturnValue(fakeChat({ addToolOutput }));

  renderConsole(<AgentConsole />, { agent });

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
