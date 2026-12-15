import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentConsole } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import type { ChatLike } from '@/components/agent/types';

afterEach(cleanup);

function fakeChat(): ChatLike {
  return {
    messages: [],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
    addToolApprovalResponse: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
  };
}

it('thread giữ nguyên khi console unmount rồi mount lại (đổi mode)', async () => {
  const chat = fakeChat();
  const { rerender } = render(
    <AgentConsoleProvider chat={chat}>
      <AgentConsole />
    </AgentConsoleProvider>,
  );
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: '/help' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();

  rerender(<AgentConsoleProvider chat={chat}><span>Trang</span></AgentConsoleProvider>);
  rerender(<AgentConsoleProvider chat={chat}><AgentConsole /></AgentConsoleProvider>);
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();
});
