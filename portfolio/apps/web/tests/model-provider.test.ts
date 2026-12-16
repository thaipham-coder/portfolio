import { afterEach, describe, expect, it, vi } from 'vitest';
import { getModel } from '@/agent/model/provider';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('getModel', () => {
  it('chọn provider Sandbase với model từ AGENT_MODEL_PROVIDER', () => {
    vi.stubEnv('AGENT_MODEL_PROVIDER', 'openai/gpt-test');
    vi.stubEnv('SANDBASE_API_KEY', 'sk-test');
    vi.stubEnv('OPENROUTER_API_KEY', 'sk-old');

    const model = getModel();

    expect(model.provider).toBe('sandbase.chat');
    expect(model.modelId).toBe('openai/gpt-test');
  });

  it('gửi chat completion tới Sandbase kèm SANDBASE_API_KEY', async () => {
    vi.stubEnv('AGENT_MODEL_PROVIDER', 'openai/gpt-test');
    vi.stubEnv('SANDBASE_API_KEY', 'sk-test');
    vi.stubEnv('OPENROUTER_API_KEY', 'sk-old');

    const calls: Array<{ url: string; authorization: string | null }> = [];
    const fetchStub = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      calls.push({
        url: String(input),
        authorization: headers.get('authorization'),
      });
      return new Response(
        JSON.stringify({
          id: 'test',
          created: 0,
          model: 'openai/gpt-test',
          choices: [
            {
              message: { role: 'assistant', content: 'xin chào' },
              finish_reason: 'stop',
            },
          ],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchStub);

    const model = getModel();
    await model.doGenerate({
      prompt: [{ role: 'user', content: [{ type: 'text', text: 'chào' }] }],
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('https://api.sandbase.ai/v1/chat/completions');
    expect(calls[0]?.authorization).toBe('Bearer sk-test');
  });

  it('báo lỗi khi thiếu SANDBASE_API_KEY', () => {
    vi.stubEnv('AGENT_MODEL_PROVIDER', 'openai/gpt-test');
    vi.stubEnv('SANDBASE_API_KEY', '');
    vi.stubEnv('OPENROUTER_API_KEY', 'sk-old');

    expect(() => getModel()).toThrow('Agent model chưa được cấu hình');
  });

  it('báo lỗi khi thiếu AGENT_MODEL_PROVIDER', () => {
    vi.stubEnv('SANDBASE_API_KEY', 'sk-test');
    vi.stubEnv('OPENROUTER_API_KEY', 'sk-old');

    expect(() => getModel()).toThrow('Agent model chưa được cấu hình');
  });
});
