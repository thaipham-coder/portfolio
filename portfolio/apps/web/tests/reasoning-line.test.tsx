import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ReasoningLine } from '@/components/agent/reasoning-line';

afterEach(cleanup);

it('không tự mở và không hiện text reasoning khi đang stream', () => {
  render(
    <ReasoningLine
      part={{ type: 'reasoning', text: 'Suy nghĩ tiếng Anh', state: 'streaming' }}
      streaming
    />,
  );

  expect(screen.getByText('Đang suy nghĩ...')).toBeTruthy();
  expect(screen.queryByText('Suy nghĩ tiếng Anh')).toBeNull();
  expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('false');
});

it('sau khi stream xong vẫn đóng, text nằm sau toggle', () => {
  render(
    <ReasoningLine
      part={{ type: 'reasoning', text: 'Suy nghĩ tiếng Anh', state: 'done' }}
      streaming={false}
    />,
  );

  expect(screen.getByText('Suy nghĩ')).toBeTruthy();
  expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('false');
});
