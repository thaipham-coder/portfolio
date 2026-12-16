import { readFile } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';

// The model provider is only a switch here: no test needs a live model.
vi.mock('@/agent/model/provider', () => ({
  getModel: () => {
    throw new Error('Agent model chưa được cấu hình');
  },
}));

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

  it('has no toolApproval for book_submit', async () => {
    const source = await readFile('src/app/api/agent-chat/route.ts', 'utf8');
    expect(source).not.toContain('toolApproval');
    expect(source).toContain('maxDuration = 60');
    expect(maxDuration).toBe(60);
  });
});
