import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/agent/confirm';
import { AgentConsole, type ChatLike } from '@/components/agent-console';
import type { ChatMessageLike } from '@/components/agent/types';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';

afterEach(cleanup);

function fakeChat(overrides: Partial<ChatLike> = {}): ChatLike {
  return {
    messages: [],
    sendMessage: vi.fn(),
    addToolOutput: vi.fn(),
    addToolApprovalResponse: vi.fn(),
    setMessages: vi.fn(),
    status: 'ready',
    ...overrides,
  };
}

function approvalMessage(approval: { id?: string; isAutomatic?: boolean }): ChatMessageLike {
  return {
    id: 'm1',
    role: 'assistant',
    parts: [
      {
        type: 'tool-book_submit',
        toolName: 'book_submit',
        toolCallId: 'call-1',
        state: 'approval-requested',
        approval,
      },
    ],
  };
}

/**
 * Mounts the console inside `ConfirmProvider` (as the app layout does), then
 * delivers the approval request like a streamed model reply would: after
 * mount, once the provider's listener effect has subscribed.
 */
function renderApproval(
  approval: { id?: string; isAutomatic?: boolean },
  overrides: Partial<ChatLike> = {},
) {
  const chat = fakeChat(overrides);
  const tree = (next: ChatLike) => (
    <ConfirmProvider>
      <AgentConsoleProvider chat={next}>
        <AgentConsole />
      </AgentConsoleProvider>
    </ConfirmProvider>
  );
  const result = render(tree(chat));
  result.rerender(tree({ ...chat, messages: [approvalMessage(approval)] }));
  return { ...result, chat };
}

it('tool part approval-requested mở dialog xác nhận; Cho phép gửi approved: true', async () => {
  const { chat } = renderApproval({ id: 'appr-1' });

  expect(await screen.findByText('Xác nhận đặt lịch')).toBeTruthy();

  // The thread only shows the pending state: the AlertDialog is the sole gate.
  const thread = screen.getByLabelText('Hội thoại');
  expect(within(thread).queryByRole('button', { name: 'Approve' })).toBeNull();
  expect(within(thread).queryByRole('button', { name: 'Deny' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Cho phép' }));

  await waitFor(() =>
    expect(chat.addToolApprovalResponse).toHaveBeenCalledWith({ id: 'appr-1', approved: true }),
  );
});

it('Hủy trong dialog gửi approved: false kèm lý do từ chối', async () => {
  const { chat } = renderApproval({ id: 'appr-1' });

  expect(await screen.findByText('Xác nhận đặt lịch')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));

  await waitFor(() =>
    expect(chat.addToolApprovalResponse).toHaveBeenCalledWith({
      id: 'appr-1',
      approved: false,
      reason: 'Người dùng từ chối',
    }),
  );
});

it('approval tự động (isAutomatic) không mở dialog và không trả lời', () => {
  const { chat } = renderApproval({ id: 'appr-2', isAutomatic: true });

  expect(screen.queryByText('Xác nhận đặt lịch')).toBeNull();
  expect(chat.addToolApprovalResponse).not.toHaveBeenCalled();
});
