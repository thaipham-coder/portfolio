import { readFile } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';

// The model provider is only a switch here: no test needs a live model. The
// streamText mock captures the route's options so the sanitizer and the error
// mapping are asserted on what the route really passes.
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

function request(body: unknown = { messages: [] }, headers?: HeadersInit) {
  return new Request('http://localhost/api/agent-chat', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

describe('POST /api/agent-chat', () => {
  it('trả 503 khi model chưa được cấu hình', async () => {
    const response = await POST(request());

    expect(response.status).toBe(503);
  });

  it('trả 403 khi Origin không cùng gốc', async () => {
    const response = await POST(request({ messages: [] }, { origin: 'https://evil.example' }));

    expect(response.status).toBe(403);
  });

  it('has no toolApproval for book_submit', async () => {
    const source = await readFile('src/app/api/agent-chat/route.ts', 'utf8');
    expect(source).not.toContain('toolApproval');
    expect(source).toContain('maxDuration = 60');
    expect(maxDuration).toBe(60);
  });

  it('drops an orphan tool call and keeps the history well-formed', async () => {
    captured.configured = true;
    try {
      const response = await POST(
        request({
          messages: [
            {
              id: 'a1',
              role: 'assistant',
              parts: [
                { type: 'tool-get_profile', toolCallId: 'call-1', state: 'input-available', input: {} },
              ],
            },
          ],
        }),
      );
      expect(response.status).toBe(200);
    } finally {
      captured.configured = false;
    }

    const forwarded = JSON.stringify(captured.streamTextOptions?.messages);
    expect(forwarded).not.toContain('"tool-call"');
    expect(forwarded).toContain('Đã bỏ qua thao tác không có kết quả.');
  });

  it('maps a provider failure to a Vietnamese message in the UI stream', async () => {
    captured.streamParts = [{ type: 'error', error: new Error('429 free-models-per-day') }];
    captured.configured = true;
    try {
      const response = await POST(request());
      const text = await response.text();
      expect(text).toContain('Đã hết lượt gọi miễn phí, thử lại sau.');
      expect(text).not.toContain('An error occurred.');
    } finally {
      captured.configured = false;
      captured.streamParts = [];
    }
  });

  it('logs the provider error from streamText instead of returning a message', async () => {
    const error = new Error('provider exploded');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    captured.configured = true;
    try {
      await POST(request());
    } finally {
      captured.configured = false;
    }

    try {
      const onError = captured.streamTextOptions?.onError as
        | ((event: { error: unknown }) => unknown)
        | undefined;
      expect(onError?.({ error })).toBeUndefined();
      expect(spy).toHaveBeenCalledWith('[agent-chat] stream error:', error);
    } finally {
      spy.mockRestore();
    }
  });

  it('tags streamText with functionId and no runtime context by default', async () => {
    captured.configured = true;
    try {
      await POST(request());
    } finally {
      captured.configured = false;
    }
    const telemetry = captured.streamTextOptions?.telemetry as Record<string, unknown>;
    expect(telemetry.functionId).toBe('agent-chat');
    expect(captured.streamTextOptions?.runtimeContext).toBeUndefined();
    expect(telemetry.includeRuntimeContext).toBeUndefined();
  });

  it('passes a valid chatId as filtered runtime context', async () => {
    captured.configured = true;
    try {
      await POST(request({ messages: [], chatId: 'chat-123' }));
    } finally {
      captured.configured = false;
    }
    expect(captured.streamTextOptions?.runtimeContext).toEqual({ chatId: 'chat-123' });
    const telemetry = captured.streamTextOptions?.telemetry as Record<string, unknown>;
    expect(telemetry.includeRuntimeContext).toEqual({ chatId: true });
  });

  it('ignores an invalid chatId without failing the request', async () => {
    captured.configured = true;
    try {
      const longId = 'x'.repeat(129);
      for (const chatId of [42, '', longId, { nested: true }]) {
        const response = await POST(request({ messages: [], chatId }));
        expect(response.status).toBe(200);
        expect(captured.streamTextOptions?.runtimeContext).toBeUndefined();
      }
    } finally {
      captured.configured = false;
    }
  });
});
