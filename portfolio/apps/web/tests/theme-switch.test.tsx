import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeSwitch } from '@/components/theme-switch';

const setTheme = vi.fn();
// Faithful next-themes mock: setTheme updates the value the hook returns, so
// clicking an option re-renders with that option active (like the real provider).
vi.mock('next-themes', async () => {
  const { useState } = await import('react');
  return {
    useTheme: () => {
      const [theme, setThemeState] = useState('system');
      return {
        theme,
        setTheme: (next: string) => {
          setTheme(next);
          setThemeState(next);
        },
      };
    },
  };
});

afterEach(cleanup);

it('chọn ba giá trị gọi setTheme', () => {
  render(<ThemeSwitch />);
  fireEvent.click(screen.getByRole('button', { name: 'Sáng' }));
  expect(setTheme).toHaveBeenCalledWith('light');
  fireEvent.click(screen.getByRole('button', { name: 'Tối' }));
  expect(setTheme).toHaveBeenCalledWith('dark');
  fireEvent.click(screen.getByRole('button', { name: 'Hệ thống' }));
  expect(setTheme).toHaveBeenCalledWith('system');
});
