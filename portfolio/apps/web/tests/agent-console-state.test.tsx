import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentConsole } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import type { ChatLike } from '@/components/agent/types';

afterEach(cleanup);

function fakeChat(): ChatLike {
  return { messages: [], sendMessage: vi.fn(), addToolOutput: vi.fn(), setMessages: vi.fn(), status: 'ready' };
}

it('đổi variant không reset thread', async () => {
  const chat = fakeChat();
  const { rerender } = render(
    <AgentConsoleProvider agent={{ snapshot: () => [], query: vi.fn(), act: vi.fn() }} chat={chat}>
      <AgentConsole variant="inline" />
    </AgentConsoleProvider>,
  );
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: '/help' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();

  rerender(
    <AgentConsoleProvider agent={{ snapshot: () => [], query: vi.fn(), act: vi.fn() }} chat={chat}>
      <AgentConsole variant="sheet" />
    </AgentConsoleProvider>,
  );
  fireEvent.keyDown(window, { key: 'A', code: 'KeyA', ctrlKey: true, shiftKey: true });
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();
});

it('inline không có nút nổi; sheet có nút nổi', () => {
  const chat = fakeChat();
  const { rerender } = render(
    <AgentConsoleProvider chat={chat}>
      <AgentConsole variant="inline" />
    </AgentConsoleProvider>,
  );
  expect(screen.queryByRole('button', { name: 'Mở Agent console' })).toBeNull();
  rerender(
    <AgentConsoleProvider chat={chat}>
      <AgentConsole variant="sheet" />
    </AgentConsoleProvider>,
  );
  expect(screen.getByRole('button', { name: 'Mở Agent console' })).toBeTruthy();
});
