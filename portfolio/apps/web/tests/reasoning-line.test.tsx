import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ReasoningLine } from '@/components/agent/reasoning-line';

afterEach(cleanup);

it('đang streaming chỉ hiện nhãn, không hiện text reasoning', () => {
  render(
    <ReasoningLine
      part={{ type: 'reasoning', state: 'streaming', text: 'Mình đang cân nhắc' }}
      streaming
    />,
  );

  expect(screen.getByText('Đang suy nghĩ...')).toBeTruthy();
  expect(screen.queryByText('Mình đang cân nhắc')).toBeNull();
});

it('stream xong text nằm sau toggle đóng, mở được', () => {
  render(<ReasoningLine part={{ type: 'reasoning', text: 'Mình đã cân nhắc' }} streaming={false} />);

  expect(screen.queryByText('Mình đã cân nhắc')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: /Suy nghĩ/ }));

  expect(screen.getByText('Mình đã cân nhắc')).toBeTruthy();
});
