'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { ThemeAgentControl } from '@/agent/primitives/theme-control';

/**
 * Keeps the theme surface mounted for the agent without any mouse control:
 * the value is announced as screen-reader text only.
 */
export function ThemeBridge() {
  const { theme, setTheme } = useTheme();

  // useTheme() is undefined until mounted: render only after it, to avoid a
  // hydration mismatch.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!mounted) {
    return null;
  }

  return (
    <ThemeAgentControl value={theme ?? 'system'} onValueChange={setTheme}>
      <span className="sr-only">Theme: {theme ?? 'system'}</span>
    </ThemeAgentControl>
  );
}
