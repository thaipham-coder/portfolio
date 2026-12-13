import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Input } from '@thaipham-coder/ui/components/input';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { stageFromToolPart, toolPartEvent } from '@/agent/model/tool-activity';
import { AgentConsole, type ChatLike } from '@/components/agent-console';

const useChatMock = vi.hoisted(() => vi.fn());

vi.mock('@ai-sdk/react', () => ({ useChat: useChatMock }));

afterEach(cleanup);

function fakeChat(overrides: Partial<ChatLike> = {}): ChatLike {
  return {
    messages: [],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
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

// The console's Input is Base UI's, which reports typing through
// `onValueChange`. Base UI derives that from the native `change` event, so
// firing `change` drives the console exactly as typing does; the contract
// test at the bottom pins that mapping so this helper cannot silently stop
// reaching the parser.
function submit(value: string) {
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
}

it('/snapshot hiển thị JSON từ agent', async () => {
  const agent = { snapshot: () => [{ ref: 'c1', component: 'theme' }], query: vi.fn(), act: vi.fn() };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
});

it('/act book submit hiển thị lỗi khi bị từ chối, không treo', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn(async () => ({ ok: false, error: { step: 0, message: 'Refused' } })) };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/act book submit');
  expect(await screen.findByText(/Refused/)).toBeTruthy();
});

it('/query gọi agent.query với nội dung sau lệnh', async () => {
  const query = vi.fn(async () => [{ ref: 'q1', component: 'select' }]);
  const agent = { snapshot: () => [], query, act: vi.fn() };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/query giao diện');
  expect(await screen.findByText(/q1/)).toBeTruthy();
  expect(query).toHaveBeenCalledWith({ text: 'giao diện' });
});

it('/help in danh sách lệnh và /clear xóa log', async () => {
  const agent = { snapshot: () => [{ ref: 'c1' }], query: vi.fn(), act: vi.fn() };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/help');
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();
  expect(screen.getByText(/\/go home/)).toBeTruthy();
  expect(screen.getByText(/\/open github/)).toBeTruthy();
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
  submit('/clear');
  expect(screen.queryByText(/c1/)).toBeNull();
});

it('lệnh sai cú pháp hiển thị lỗi parse', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn() };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/không phải lệnh');
  expect(await screen.findByText(/Lệnh không hợp lệ/)).toBeTruthy();
});

it('/go blog gửi bước navigate tới site-nav', async () => {
  const act = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/go blog');
  expect(await screen.findByText(/"ok": true/)).toBeTruthy();
  expect(act).toHaveBeenCalledWith({
    steps: [{ ref: 'Dieu huong trang', action: 'navigate', args: ['/blog'] }],
  });
});

it('/open github gửi bước openExternal tới site-nav', async () => {
  const act = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/open github');
  expect(await screen.findByText(/"ok": true/)).toBeTruthy();
  expect(act).toHaveBeenCalledWith({
    steps: [{ ref: 'Dieu huong trang', action: 'openExternal', args: ['github'] }],
  });
});

it('/go evil://x hiển thị lỗi parse và không gọi act', async () => {
  const act = vi.fn();
  const agent = { snapshot: () => [], query: vi.fn(), act };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/go evil://x');
  expect(await screen.findByText(/Đích không hợp lệ/)).toBeTruthy();
  expect(act).not.toHaveBeenCalled();
});

it('Input chuyển native change thành onValueChange', () => {
  const onValueChange = vi.fn();
  render(<Input aria-label="probe" onValueChange={onValueChange} />);

  fireEvent.change(screen.getByLabelText('probe'), { target: { value: 'abc' } });

  expect(onValueChange.mock.calls[0]?.[0]).toBe('abc');
});

it('tin nhắn không phải lệnh được gửi cho model', () => {
  const sendMessage = vi.fn();
  useChatMock.mockReturnValue(fakeChat({ sendMessage }));

  render(<AgentConsole defaultOpen />);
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

it('hiển thị text assistant trong bubble và timeline cho tool part', () => {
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

  render(<AgentConsole agent={agent} chat={chat} defaultOpen />);

  const bubble = screen.getByText('Xin chào từ model');
  expect(bubble.getAttribute('data-slot')).toBe('bubble');
  expect(screen.getByText('Hoàn tất')).toBeTruthy();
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

  render(<AgentConsole agent={agent} defaultOpen />);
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

  render(<AgentConsole agent={agent} defaultOpen />);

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
