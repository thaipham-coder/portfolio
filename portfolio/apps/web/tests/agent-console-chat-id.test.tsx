import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AgentConsoleProvider,
  useAgentConsole,
} from '@/components/agent/use-agent-console';
import { profile } from '@/data/profile';

afterEach(cleanup);

function Probe() {
  const { submit, newChat, busy } = useAgentConsole();
  return (
    <>
      <button onClick={() => void submit('xin chào')}>send</button>
      <button onClick={() => newChat()}>new</button>
      <span data-testid="busy">{busy ? 'busy' : 'idle'}</span>
    </>
  );
}

function sse(chunks: Array<Record<string, unknown>>): string {
  return chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join('') + 'data: [DONE]\n\n';
}

describe('agent console chat id', () => {
  it('gửi cùng chatId cho request tự động sau tool call và đổi khi tạo chat mới', async () => {
    const requests: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const index = requests.length;
        requests.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        // Lượt lẻ trả tool call để console tự chạy tool rồi auto-send lượt chẵn.
        const chunks =
          index % 2 === 0
            ? [
                { type: 'start' },
                { type: 'start-step' },
                {
                  type: 'tool-input-available',
                  toolCallId: `call-${index}`,
                  toolName: 'get_profile',
                  input: {},
                },
                { type: 'finish-step' },
                { type: 'finish' },
              ]
            : [
                { type: 'start' },
                { type: 'start-step' },
                { type: 'text-start', id: `text-${index}` },
                { type: 'text-delta', id: `text-${index}`, delta: 'Xong.' },
                { type: 'text-end', id: `text-${index}` },
                { type: 'finish-step' },
                { type: 'finish' },
              ];
        return new Response(sse(chunks), {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        });
      }),
    );

    try {
      render(
        <AgentConsoleProvider profile={profile} posts={[]} onOpenBooking={() => {}}>
          <Probe />
        </AgentConsoleProvider>,
      );
      fireEvent.click(screen.getByText('send'));

      await waitFor(() => expect(requests).toHaveLength(2));
      expect(typeof requests[0].chatId).toBe('string');
      expect(requests[0].chatId).not.toBe('');
      expect(requests[1].chatId).toBe(requests[0].chatId);

      fireEvent.click(screen.getByText('send'));
      await waitFor(() => expect(requests).toHaveLength(4));
      expect(requests[2].chatId).toBe(requests[0].chatId);
      expect(requests[3].chatId).toBe(requests[0].chatId);

      fireEvent.click(screen.getByText('new'));
      fireEvent.click(screen.getByText('send'));

      await waitFor(() => expect(requests).toHaveLength(6));
      expect(requests[4].chatId).not.toBe(requests[0].chatId);
      expect(requests[5].chatId).toBe(requests[4].chatId);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('giữ chatId khi tool chậm resolve sau khi stream kết thúc', async () => {
    const requests: Array<Record<string, unknown>> = [];
    let resolveAvailability: ((response: Response) => void) | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url =
          typeof input === 'string' ? input : input instanceof Request ? input.url : input.href;
        if (url.includes('/api/availability')) {
          return new Promise<Response>((resolve) => {
            resolveAvailability = resolve;
          });
        }
        const index = requests.length;
        requests.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        const chunks =
          index === 0
            ? [
                { type: 'start' },
                { type: 'start-step' },
                {
                  type: 'tool-input-available',
                  toolCallId: 'call-availability',
                  toolName: 'get_availability',
                  input: { date: '2026-12-20' },
                },
                { type: 'finish-step' },
                { type: 'finish' },
              ]
            : [
                { type: 'start' },
                { type: 'start-step' },
                { type: 'text-start', id: `text-${index}` },
                { type: 'text-delta', id: `text-${index}`, delta: 'Xong.' },
                { type: 'text-end', id: `text-${index}` },
                { type: 'finish-step' },
                { type: 'finish' },
              ];
        return Promise.resolve(
          new Response(sse(chunks), {
            status: 200,
            headers: { 'content-type': 'text/event-stream' },
          }),
        );
      }),
    );

    try {
      render(
        <AgentConsoleProvider profile={profile} posts={[]} onOpenBooking={() => {}}>
          <Probe />
        </AgentConsoleProvider>,
      );
      fireEvent.click(screen.getByText('send'));

      await waitFor(() => expect(requests).toHaveLength(1));
      await waitFor(() => expect(resolveAvailability).toBeDefined());
      // Stream đã kết thúc trong khi tool còn chờ availability resolve.
      await waitFor(() => expect(screen.getByTestId('busy').textContent).toBe('idle'));
      await new Promise((resolve) => setTimeout(resolve, 0));

      resolveAvailability?.(
        new Response(JSON.stringify({ slots: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );

      await waitFor(() => expect(requests).toHaveLength(2));
      expect(requests[1].chatId).toBe(requests[0].chatId);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
