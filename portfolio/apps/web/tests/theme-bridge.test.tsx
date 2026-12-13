import { cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeBridge } from '@/components/theme-bridge';

const themeState = vi.hoisted(() => ({ setTheme: vi.fn() }));

// Faithful next-themes mock: setTheme updates the value the hook returns, so
// the controlled primitive sees its value change like in the real provider.
vi.mock('next-themes', async () => {
  const { useState } = await import('react');
  return {
    useTheme: () => {
      const [theme, setThemeState] = useState('light');
      return {
        theme,
        setTheme: (next: string) => {
          themeState.setTheme(next);
          setThemeState(next);
        },
      };
    },
  };
});

afterEach(() => {
  cleanup();
  themeState.setTheme.mockClear();
});

describe('ThemeBridge', () => {
  it('renders a named theme group', () => {
    render(<ThemeBridge />);

    expect(screen.getByRole('group', { name: 'Giao diện' })).toBeTruthy();
  });

  it('sets the theme through the agent', async () => {
    const agent = createAgent();
    render(<ThemeBridge />);

    const result = await agent.act({
      steps: [{ ref: 'Giao diện', action: 'setValue', args: ['dark'] }],
    });

    expect(result.ok).toBe(true);
    expect(themeState.setTheme).toHaveBeenCalledWith('dark');
  });
});
