import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ChatView } from '@/components/agent/chat-view';
import type { ChatPartLike, ThreadItem } from '@/components/agent/types';
import type { Project } from '@/data/profile';

afterEach(cleanup);

const project: Project = {
  slug: 'alpha',
  title: 'Alpha',
  description: 'Dự án Alpha',
  tags: ['AI'],
  body: 'Chi tiết Alpha',
};

function assistantThread(parts: ChatPartLike[]): ThreadItem[] {
  return [
    { kind: 'chat', id: 'chat:1', message: { id: 'm1', role: 'assistant', parts } },
  ];
}

const projectsOutput = { kind: 'projects', items: [project] };

it('tool còn chạy: chưa hiện gợi ý câu hỏi tiếp theo', () => {
  render(
    <ChatView
      items={assistantThread([{ type: 'tool-get_profile', state: 'input-available' }])}
      emptyLabel=""
      busy
      onFollowUp={vi.fn()}
    />,
  );

  expect(screen.queryByRole('button', { name: 'Dự án nổi bật nhất?' })).toBeNull();
});

it('có output nhưng text còn stream: chưa hiện card và gợi ý', () => {
  render(
    <ChatView
      items={assistantThread([
        { type: 'tool-get_projects', state: 'output-available', output: projectsOutput },
        { type: 'text', state: 'streaming', text: 'Đang viết câu trả lời' },
      ])}
      emptyLabel=""
      busy
      onFollowUp={vi.fn()}
    />,
  );

  expect(screen.queryByText(project.title)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Kinh nghiệm của bạn?' })).toBeNull();
});

it('tool vừa trả output, text chưa bắt đầu: chưa hiện gợi ý', () => {
  render(
    <ChatView
      items={assistantThread([
        { type: 'tool-get_profile', state: 'output-available', output: { kind: 'profile', name: 'X' } },
      ])}
      emptyLabel=""
      busy
      onFollowUp={vi.fn()}
    />,
  );

  expect(screen.queryByRole('button', { name: 'Dự án nổi bật nhất?' })).toBeNull();
});

it('câu hỏi mới đang suy nghĩ: gợi ý của câu cũ phải ẩn đi', () => {
  render(
    <ChatView
      items={[
        ...assistantThread([
          { type: 'tool-get_projects', state: 'output-available', output: projectsOutput },
          { type: 'text', state: 'done', text: 'Đây là dự án nổi bật.' },
        ]),
        { kind: 'chat', id: 'chat:2', message: { id: 'm2', role: 'user', parts: [{ type: 'text', text: 'Còn gì nữa?' }] } },
      ]}
      emptyLabel=""
      busy
      onFollowUp={vi.fn()}
    />,
  );

  expect(screen.queryByRole('button', { name: 'Kinh nghiệm của bạn?' })).toBeNull();
});

it('answer hoàn tất: hiện card và gợi ý', () => {
  render(
    <ChatView
      items={assistantThread([
        { type: 'tool-get_projects', state: 'output-available', output: projectsOutput },
        { type: 'text', state: 'done', text: 'Đây là dự án nổi bật.' },
      ])}
      emptyLabel=""
      onFollowUp={vi.fn()}
    />,
  );

  expect(screen.getByText(project.title)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Kinh nghiệm của bạn?' })).toBeTruthy();
});
