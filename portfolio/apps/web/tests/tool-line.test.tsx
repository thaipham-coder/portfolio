import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ToolLine } from '@/components/agent/tool-line';

afterEach(cleanup);

it('không tự mở output của tool khi vừa chạy xong', () => {
  render(
    <ToolLine
      part={{
        type: 'tool-get_profile',
        toolName: 'get_profile',
        state: 'output-available',
        output: { name: 'Thái' },
      }}
    />,
  );

  expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('false');
});
