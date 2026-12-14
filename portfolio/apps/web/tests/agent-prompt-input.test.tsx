import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentPromptInput } from '@/components/agent/prompt-input';

afterEach(cleanup);

it('reports typed text and submits on form submit', () => {
  const onValueChange = vi.fn();
  const onSubmit = vi.fn();
  render(<AgentPromptInput value="" onValueChange={onValueChange} onSubmit={onSubmit} busy={false} />);
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value: '/snapshot' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
  expect(onValueChange.mock.calls[0]?.[0]).toBe('/snapshot');
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

it('submits on Enter and leaves Shift+Enter for a new line', () => {
  const onSubmit = vi.fn();
  render(<AgentPromptInput value="" onValueChange={vi.fn()} onSubmit={onSubmit} busy={false} />);
  const textarea = screen.getByLabelText('Lệnh');
  // Not cancelled, so the browser still inserts the newline.
  expect(fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true })).toBe(true);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(fireEvent.keyDown(textarea, { key: 'Enter' })).toBe(false);
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

it('does not submit on the Enter that commits an IME composition', () => {
  const onSubmit = vi.fn();
  render(<AgentPromptInput value="" onValueChange={vi.fn()} onSubmit={onSubmit} busy={false} />);
  fireEvent.keyDown(screen.getByLabelText('Lệnh'), { key: 'Enter', isComposing: true });
  expect(onSubmit).not.toHaveBeenCalled();
});

it('names the textarea from label and the submit button Gửi', () => {
  render(
    <AgentPromptInput
      value=""
      onValueChange={vi.fn()}
      onSubmit={vi.fn()}
      busy={false}
      label="Câu hỏi"
    />,
  );
  expect(screen.getByLabelText('Câu hỏi')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Gửi' })).toBeTruthy();
});

it('does not show a status line while busy', () => {
  render(<AgentPromptInput value="" onValueChange={vi.fn()} onSubmit={vi.fn()} busy />);
  expect(screen.queryByText('Model đang trả lời...')).toBeNull();
});

it('shows a Dừng button while busy with onStop and calls it', () => {
  const onStop = vi.fn();
  render(
    <AgentPromptInput value="" onValueChange={vi.fn()} onSubmit={vi.fn()} busy onStop={onStop} />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
  expect(onStop).toHaveBeenCalledTimes(1);
});

it('hides the Dừng button unless both busy and onStop', () => {
  const { rerender } = render(
    <AgentPromptInput value="" onValueChange={vi.fn()} onSubmit={vi.fn()} busy />,
  );
  expect(screen.queryByRole('button', { name: 'Dừng' })).toBeNull();
  rerender(
    <AgentPromptInput value="" onValueChange={vi.fn()} onSubmit={vi.fn()} busy={false} onStop={vi.fn()} />,
  );
  expect(screen.queryByRole('button', { name: 'Dừng' })).toBeNull();
});

it('shows an error line when error', () => {
  render(<AgentPromptInput value="" onValueChange={vi.fn()} onSubmit={vi.fn()} busy={false} error />);
  expect(screen.getByText(/Model gặp lỗi/)).toBeTruthy();
});
