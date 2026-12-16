import type { ModelMessage } from 'ai';
import { describe, expect, it, vi } from 'vitest';

// The model provider is only a switch here: the route's configuration is
// asserted on what it passes to `streamText`, which is captured below.
const captured = vi.hoisted(() => ({
  configured: false,
  streamTextOptions: undefined as Record<string, unknown> | undefined,
  streamParts: [] as unknown[],
}));

vi.mock('@/agent/model/provider', () => ({
  getModel: () => {
    if (!captured.configured) throw new Error('Agent model chưa được cấu hình');
    return { modelId: 'test-model', provider: 'test' };
  },
}));

vi.mock('ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ai')>();
  return {
    ...actual,
    streamText: (options: Record<string, unknown>) => {
      captured.streamTextOptions = options;
      return {
        stream: new ReadableStream({
          start(controller) {
            for (const part of captured.streamParts) controller.enqueue(part);
            controller.close();
          },
        }),
      };
    },
  };
});

import { POST, maxDuration } from '@/app/api/agent-chat/route';

function request(headers?: HeadersInit) {
  return new Request('http://localhost/api/agent-chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({ messages: [] }),
  });
}

function requestWithMessages(messages: unknown[]) {
  return new Request('http://localhost/api/agent-chat', {
    method: 'POST',
    body: JSON.stringify({ messages }),
  });
}

function sentMessages(): ModelMessage[] {
  return captured.streamTextOptions?.messages as ModelMessage[];
}

async function captureRun<T>(run: () => Promise<T>): Promise<T> {
  captured.configured = true;
  try {
    return await run();
  } finally {
    captured.configured = false;
  }
}

describe('POST /api/agent-chat', () => {
  it('trả 503 khi model chưa được cấu hình', async () => {
    const response = await POST(request());

    expect(response.status).toBe(503);
  });

  it('trả 403 khi Origin không cùng gốc', async () => {
    const response = await POST(request({ origin: 'https://evil.example' }));

    expect(response.status).toBe(403);
  });

  it('khai báo maxDuration 60 và toolApproval cho book_submit', async () => {
    captured.configured = true;
    try {
      await POST(request());
    } finally {
      captured.configured = false;
    }

    // A long booking turn spends two model calls (native approval, then the
    // policy-gated run); the route must keep the raised budget.
    expect(maxDuration).toBe(60);
    // The native approval is the first of the two gates; a silent regression
    // to `not-applicable` would pass every unit test without this.
    expect(captured.streamTextOptions?.toolApproval).toEqual({
      book_submit: { type: 'user-approval', reason: 'Gửi đặt lịch cần xác nhận' },
    });
  });

  it('bỏ tool call không có kết quả và thêm text thay thế khi message rỗng', async () => {
    await captureRun(() =>
      POST(
        requestWithMessages([
          { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Tìm dự án React' }] },
          {
            id: 'a1',
            role: 'assistant',
            parts: [
              {
                type: 'tool-query',
                toolCallId: 'call-orphan',
                state: 'input-available',
                input: { tag: 'react' },
              },
            ],
          },
        ]),
      ),
    );

    const messages = sentMessages();
    const toolCallIds = messages
      .filter((message) => message.role === 'assistant')
      .flatMap((message) => (typeof message.content === 'string' ? [] : message.content))
      .filter((part) => part.type === 'tool-call')
      .map((part) => part.toolCallId);

    expect(toolCallIds).not.toContain('call-orphan');
    expect(messages).toContainEqual({
      role: 'assistant',
      content: [{ type: 'text', text: 'Đã bỏ qua thao tác không có kết quả.' }],
    });
  });

  it('log lỗi provider ở streamText, không giả vờ trả message cho SDK', async () => {
    const error = new Error('provider exploded');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await captureRun(() => POST(request()));

      const onError = captured.streamTextOptions?.onError as
        | ((event: { error: unknown }) => unknown)
        | undefined;

      expect(onError?.({ error })).toBeUndefined();
      expect(spy).toHaveBeenCalledWith('[agent-chat] stream error:', error);
    } finally {
      spy.mockRestore();
    }
  });

  it('hiển thị thông báo tiếng Việt thay cho "An error occurred." trong UI stream', async () => {
    captured.streamParts = [{ type: 'error', error: new Error('429 free-models-per-day') }];
    try {
      const response = await captureRun(() => POST(request()));

      expect(await response.text()).toContain('Đã hết lượt gọi miễn phí, thử lại sau.');
    } finally {
      captured.streamParts = [];
    }
  });
});
