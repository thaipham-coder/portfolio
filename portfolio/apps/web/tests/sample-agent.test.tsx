import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleComposer } from '@/components/sample/agent/composer';
import { SampleChatTurn } from '@/components/sample/agent/turn';
import { SampleWelcome } from '@/components/sample/agent/welcome';
import { STARTER_PROMPTS } from '@/components/agent/starter-prompts';
import type { ThreadItem } from '@/components/agent/types';

afterEach(cleanup);

it('welcome hiện lời chào của trợ lý và gửi starter', () => {
  const onSubmit = vi.fn();
  render(<SampleWelcome onSubmit={onSubmit} />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
    'Xin chào, mình là trợ lý của Hồng Thái.',
  );
  fireEvent.click(screen.getByRole('button', { name: STARTER_PROMPTS[0].label }));
  expect(onSubmit).toHaveBeenCalledWith(STARTER_PROMPTS[0].label);
});

it('hint bàn phím bằng tiếng Việt', () => {
  render(<SampleWelcome onSubmit={() => {}} />);
  const hint = screen.getByText(/để nhập/);
  expect(hint.textContent).toContain('⌘B');
  expect(hint.textContent).toContain('để mở/đóng sidebar');
});

it('composer gửi khi Enter, giữ Shift+Enter xuống dòng', () => {
  const onSubmit = vi.fn();
  render(<SampleComposer value="xin chào" onValueChange={() => {}} onSubmit={onSubmit} busy={false} />);
  const input = screen.getByLabelText('Lệnh');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSubmit).toHaveBeenCalledOnce();
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
  expect(onSubmit).toHaveBeenCalledOnce();
});

it('khi busy hiện nút dừng và gọi onStop', () => {
  const onStop = vi.fn();
  render(<SampleComposer value="" onValueChange={() => {}} onSubmit={() => {}} busy onStop={onStop} />);
  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
  expect(onStop).toHaveBeenCalledOnce();
});

it('ô nhập chiếm hết bề ngang khung composer', () => {
  render(<SampleComposer value="" onValueChange={() => {}} onSubmit={() => {}} busy={false} />);
  const textarea = screen.getByLabelText('Lệnh');
  // jsdom không có layout: pin hợp đồng class - InputGroup xếp con theo items-center
  // nên wrapper của textarea phải tự kéo full width.
  expect(textarea.parentElement?.className).toContain('w-full');
});

it('chỉ tool cuối có widget mới render card', () => {
  const base = { slug: 'alpha', description: 'x', tags: [], body: 'y' };
  const project = { ...base, title: 'Alpha' };
  const other = { ...base, slug: 'beta', title: 'Beta' };
  render(
    <SampleChatTurn
      message={{
        id: 'm1',
        role: 'assistant',
        parts: [
          {
            type: 'tool-get_projects',
            state: 'output-available',
            output: { kind: 'projects', items: [project] },
          },
          { type: 'text', text: 'Hai dự án.' },
          {
            type: 'tool-get_projects',
            state: 'output-available',
            output: { kind: 'projects', items: [other] },
          },
        ],
      }}
      lastAssistant
      busy={false}
    />,
  );
  expect(screen.getByText(other.title)).toBeTruthy();
  expect(screen.queryByText(project.title)).toBeNull();
});

it('text đang streaming chờ nhịp thinking rồi mới hiện', () => {
  vi.useFakeTimers();
  try {
    const item: ThreadItem = {
      kind: 'chat',
      id: 'chat:1',
      message: {
        id: 'm1',
        role: 'assistant',
        parts: [{ type: 'text', state: 'streaming', text: 'Xin chào' }],
      },
    };
    render(<SampleChatTurn message={item.message} lastAssistant busy={false} />);
    expect(screen.queryByText('Xin chào')).toBeNull();
    expect(screen.getByText('Đang suy nghĩ…')).toBeTruthy();
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByText('Xin chào')).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});
