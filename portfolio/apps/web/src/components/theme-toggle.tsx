'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@thaipham-coder/ui/components/button';

/** Light/dark switch; renders only after mount so the icon matches the theme. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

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
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Đổi giao diện"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      {resolvedTheme === 'dark' ? <Moon /> : <Sun />}
    </Button>
  );
}
