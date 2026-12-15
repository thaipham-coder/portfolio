import { describe, expect, it, vi } from 'vitest';

// The model provider is only a switch here: the route's configuration is
// asserted on what it passes to `streamText`, which is captured below.
const captured = vi.hoisted(() => ({
  configured: false,
  streamTextOptions: undefined as Record<string, unknown> | undefined,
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
});
