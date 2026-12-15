import { describe, expect, it, vi } from 'vitest';

vi.mock('@/agent/model/provider', () => ({
  getModel: () => {
    throw new Error('Agent model chưa được cấu hình');
  },
}));

import { POST } from '@/app/api/agent-chat/route';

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
});
