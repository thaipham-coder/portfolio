import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentWelcome } from '@/components/agent/agent-welcome';
import { STARTER_PROMPTS } from '@/components/agent/starter-prompts';

afterEach(cleanup);

it('hiện đủ starter prompts và gửi câu đã chọn', () => {
  const onSubmit = vi.fn();
  render(<AgentWelcome onSubmit={onSubmit} />);
  expect(screen.getAllByRole('button')).toHaveLength(STARTER_PROMPTS.length);
  fireEvent.click(screen.getByRole('button', { name: STARTER_PROMPTS[0].label }));
  expect(onSubmit).toHaveBeenCalledWith(STARTER_PROMPTS[0].label);
});

it('render children (ô nhập) trong cụm giữa và hint bàn phím', () => {
  render(<AgentWelcome onSubmit={vi.fn()}><div>ô nhập</div></AgentWelcome>);
  expect(screen.getByText('ô nhập')).toBeTruthy();
  expect(screen.getByText(/⌘B/)).toBeTruthy();
});

it('mời hỏi về nội dung portfolio, không nhắc điều hướng trang', () => {
  render(<AgentWelcome onSubmit={vi.fn()} />);
  expect(
    screen.getByText('Hỏi mình về kinh nghiệm, dự án hay bài viết của Hồng Thái.'),
  ).toBeTruthy();
  expect(screen.queryByText(/điều hướng/)).toBeNull();
});
