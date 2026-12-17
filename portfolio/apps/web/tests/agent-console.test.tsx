import type { ReactElement } from 'react';
import type { Post } from '@thaipham-coder/blog';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AgentConsole, type ChatLike, type ChatMessageLike } from '@/components/agent-console';
import { STARTER_PROMPTS } from '@/components/agent/starter-prompts';
import {
  AgentConsoleProvider,
  AUTO_SEND_CAP,
  AUTO_SEND_CLOSING,
} from '@/components/agent/use-agent-console';
import { availability } from '@/config/availability';
import { profile } from '@/data/profile';

const useChatMock = vi.hoisted(() => vi.fn());

vi.mock('@ai-sdk/react', () => ({ useChat: useChatMock }));

const posts: Post[] = [];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderConsole(ui: ReactElement, props: { chat?: ChatLike } = {}) {
  return render(
    <AgentConsoleProvider profile={profile} posts={posts} onOpenBooking={vi.fn()} {...props}>
      {ui}
    </AgentConsoleProvider>,
  );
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
    sendAutomaticallyWhen: (arg: { messages: ChatMessageLike[] }) => boolean;
  };
}

// The console's prompt is a native textarea, so firing `change` drives it
// exactly as typing does.
function submit(value: string) {
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
}

it('/help chỉ hiện các lệnh còn lại và /clear xóa log', async () => {
  renderConsole(<AgentConsole />);
  submit('/help');
  expect(await screen.findByText(/\/clear/)).toBeTruthy();
  expect(screen.queryByText(/\/snapshot/)).toBeNull();
  expect(screen.queryByText(/\/go home/)).toBeNull();
  expect(screen.queryByText(/\/open github/)).toBeNull();
  submit('/clear');
  expect(screen.queryByText(/\/clear/)).toBeNull();
});

it('/help hiện nội dung trợ giúp đúng một lần, không còn nhãn stage', async () => {
  renderConsole(<AgentConsole />);

  submit('/help');
  expect(await screen.findByText(/\/clear/)).toBeTruthy();

  expect(screen.getAllByText(/\/help — danh sách lệnh/)).toHaveLength(1);
  expect(screen.queryByText('Đang chuẩn bị nội dung')).toBeNull();
  expect(screen.queryByText('Đang dựng giao diện')).toBeNull();
  expect(screen.queryByText('Hoàn tất')).toBeNull();
});

it('/clear xóa cả tin model và log lệnh', async () => {
  const chat = fakeChat({
    messages: [{ id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Cũ từ model' }] }],
  });
  renderConsole(<AgentConsole />, { chat });
  submit('/help');
  expect(await screen.findByText(/\/clear/)).toBeTruthy();
  submit('/clear');
  expect(screen.queryByText(/\/clear/)).toBeNull();
  expect(screen.queryByText('Cũ từ model')).toBeNull();
  expect(chat.setMessages).toHaveBeenCalledWith([]);
});

it('lệnh gõ tay đứng sau tin model trong cùng thread', async () => {
  const chat = fakeChat({
    messages: [{ id: 'm1', role: 'assistant', parts: [{ type: 'text', text: 'Trước' }] }],
  });
  renderConsole(<AgentConsole />, { chat });
  submit('/help');
  const before = await screen.findByText('Trước');
  const command = await screen.findByText('/help');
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
  renderConsole(<AgentConsole />);
  expect(document.activeElement).not.toBe(screen.getByLabelText('Lệnh'));

  submit('/help');

  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Lệnh')));
});

it('phím / focus ô nhập khi focus đang ở ngoài vùng soạn thảo', async () => {
  renderConsole(<AgentConsole />, { chat: fakeChat() });

  fireEvent.keyDown(document.body, { key: '/' });

  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Lệnh')));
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
  renderConsole(<AgentConsole />);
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

it('hiển thị text assistant trong thread và trace của tool', () => {
  const chat = fakeChat({
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        parts: [
          { type: 'text', text: 'Xin chào từ model' },
          {
            type: 'tool-get_profile',
            toolCallId: 'call-1',
            state: 'output-available',
            input: {},
            output: { kind: 'profile' },
          },
        ],
      },
    ],
  });

  renderConsole(<AgentConsole />, { chat });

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

it('onToolCall chạy read tool rồi trả object cho chat', async () => {
  const addToolOutput = vi.fn();
  useChatMock.mockReturnValue(fakeChat({ addToolOutput }));

  renderConsole(<AgentConsole />);

  await act(async () => {
    lastUseChatOptions().onToolCall({
      toolCall: {
        toolName: 'get_projects',
        toolCallId: 'call-1',
        input: { slugs: [profile.projects[0].slug] },
      },
    });
  });

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'get_projects',
    toolCallId: 'call-1',
    output: { kind: 'projects', items: [profile.projects[0]] },
  });
});

it('onToolCall trả output-error khi tool không hợp lệ', async () => {
  const addToolOutput = vi.fn();
  useChatMock.mockReturnValue(fakeChat({ addToolOutput }));

  renderConsole(<AgentConsole />);

  await act(async () => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'unknown_tool', toolCallId: 'call-2', input: {} },
    });
  });

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'unknown_tool',
    toolCallId: 'call-2',
    state: 'output-error',
    errorText: expect.stringContaining('Công cụ không hợp lệ'),
  });
});

it('onToolCall lấy khung giờ trống qua /api/availability', async () => {
  const addToolOutput = vi.fn();
  const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ slots: [] }) }));
  vi.stubGlobal('fetch', fetchMock);
  useChatMock.mockReturnValue(fakeChat({ addToolOutput }));

  renderConsole(<AgentConsole />);

  await act(async () => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'get_availability', toolCallId: 'call-3', input: { date: '2026-12-17' } },
    });
  });

  expect(fetchMock).toHaveBeenCalledWith('/api/availability?date=2026-12-17');
  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'get_availability',
    toolCallId: 'call-3',
    output: {
      kind: 'availability',
      date: '2026-12-17',
      slots: [],
      timezone: availability.timezone,
    },
  });
});

it('onToolCall trả lỗi availability đúng chuỗi khi fetch hỏng', async () => {
  const addToolOutput = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
  useChatMock.mockReturnValue(fakeChat({ addToolOutput }));

  renderConsole(<AgentConsole />);

  await act(async () => {
    lastUseChatOptions().onToolCall({
      toolCall: { toolName: 'get_availability', toolCallId: 'call-4', input: { date: '2026-12-17' } },
    });
  });

  expect(addToolOutput).toHaveBeenCalledWith({
    tool: 'get_availability',
    toolCallId: 'call-4',
    output: {
      kind: 'availability',
      date: '2026-12-17',
      slots: [],
      timezone: availability.timezone,
      error: 'Không tải được khung giờ trống. Vui lòng thử lại.',
    },
  });
});

it('sendAutomaticallyWhen chỉ dựa trên tool call đã hoàn tất', () => {
  renderConsole(<AgentConsole />);
  const options = lastUseChatOptions();
  const messages = (state: string): ChatMessageLike[] => [
    {
      id: 'm1',
      role: 'assistant',
      parts: [{ type: 'tool-get_profile', toolCallId: 'call-1', state }],
    },
  ];

  expect(options.sendAutomaticallyWhen({ messages: messages('output-available') })).toBe(true);
  expect(options.sendAutomaticallyWhen({ messages: messages('output-error') })).toBe(true);
  expect(options.sendAutomaticallyWhen({ messages: messages('approval-responded') })).toBe(false);
  expect(options.sendAutomaticallyWhen({ messages: messages('input-available') })).toBe(false);
});

it('sendAutomaticallyWhen dừng sau AUTO_SEND_CAP lượt liên tiếp cho cùng một câu hỏi', () => {
  renderConsole(<AgentConsole />);
  const options = lastUseChatOptions();
  const messages = (): ChatMessageLike[] => [
    { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'hỏi' }] },
    {
      id: 'm1',
      role: 'assistant',
      parts: [{ type: 'tool-get_profile', toolCallId: 'call-1', state: 'output-available' }],
    },
  ];

  const results = Array.from({ length: AUTO_SEND_CAP + 1 }, () =>
    options.sendAutomaticallyWhen({ messages: messages() }),
  );

  expect(results).toEqual([...Array.from({ length: AUTO_SEND_CAP }, () => true), false]);
});

it('cap thêm câu chốt khi lượt cuối không có text, và reset khi có câu hỏi mới', () => {
  const setMessages = vi.fn();
  renderConsole(<AgentConsole />, { chat: fakeChat({ setMessages }) });
  const options = lastUseChatOptions();
  const messages = (userId: string): ChatMessageLike[] => [
    { id: userId, role: 'user', parts: [{ type: 'text', text: 'hỏi' }] },
    {
      id: 'm1',
      role: 'assistant',
      parts: [{ type: 'tool-get_profile', toolCallId: 'call-1', state: 'output-available' }],
    },
  ];

  for (let index = 0; index < AUTO_SEND_CAP; index += 1) {
    options.sendAutomaticallyWhen({ messages: messages('u1') });
  }
  expect(options.sendAutomaticallyWhen({ messages: messages('u1') })).toBe(false);
  expect(setMessages).toHaveBeenCalledWith([
    ...messages('u1'),
    expect.objectContaining({
      role: 'assistant',
      parts: [{ type: 'text', text: AUTO_SEND_CLOSING }],
    }),
  ]);

  // A fresh user message starts a fresh run.
  expect(options.sendAutomaticallyWhen({ messages: messages('u2') })).toBe(true);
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
