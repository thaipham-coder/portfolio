import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeAgentControl } from '@/agent/primitives/theme-control';

afterEach(cleanup);

describe('ThemeAgentControl', () => {
  it('bọc nội dung trong group có tên, không gắn ARIA trạng thái của ui-sdk', () => {
    render(
      <ThemeAgentControl value="dark" onValueChange={vi.fn()}>
        <button>đích</button>
      </ThemeAgentControl>,
    );

    const group = screen.getByRole('group', { name: 'Giao diện' });
    expect(group.hasAttribute('aria-checked')).toBe(false);
    expect(group.hasAttribute('aria-expanded')).toBe(false);
    expect(group.hasAttribute('aria-pressed')).toBe(false);
  });

  it('nhận setValue từ agent và báo onValueChange với source agent', async () => {
    const agent = createAgent();
    const onValueChange = vi.fn();

    function Controlled() {
      const [value, setValue] = useState('dark');
      return (
        <ThemeAgentControl
          value={value}
          onValueChange={(next, details) => {
            onValueChange(next, details);
            setValue(next);
          }}
        >
          <button>đích</button>
        </ThemeAgentControl>
      );
    }

    render(<Controlled />);

    const result = await agent.act({
      steps: [{ ref: 'Giao diện', action: 'setValue', args: ['light'] }],
    });

    expect(result.error).toBeUndefined();
    expect(result.ok).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(
      'light',
      expect.objectContaining({ source: 'agent' }),
    );
  });
});
