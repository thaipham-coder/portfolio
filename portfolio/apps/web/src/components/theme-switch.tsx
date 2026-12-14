'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@thaipham-coder/ui/components/toggle-group';
import { motion, useReducedMotion } from 'motion/react';

const OPTIONS = [
  { id: 'light', label: 'Sáng', icon: Sun },
  { id: 'dark', label: 'Tối', icon: Moon },
  { id: 'system', label: 'Hệ thống', icon: Monitor },
] as const;

const SPRING = { type: 'spring', bounce: 0.18, duration: 0.5 } as const;

/** Light/dark/system switch; renders only after mount so the active item matches the theme. */
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const reduceMotion = useReducedMotion();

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

  const current = theme ?? 'system';

  return (
    <ToggleGroup
      aria-label="Giao diện"
      value={[current]}
      onValueChange={(next) => {
        const picked = next[0];
        // Bấm lại item đang chọn trả về []: giữ nguyên theme, đừng để pill biến mất.
        if (picked) setTheme(picked);
      }}
      className="relative grid grid-cols-3 rounded-lg bg-muted p-0.5 text-xs"
    >
      {OPTIONS.map((option) => {
        const active = current === option.id;
        const Icon = option.icon;
        return (
          <ToggleGroupItem
            key={option.id}
            value={option.id}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium transition-colors ${
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {active && (
              <motion.span
                layoutId="theme-pill"
                transition={reduceMotion ? { duration: 0 } : SPRING}
                className="absolute inset-0 -z-10 rounded-md bg-surface shadow-sm ring-1 ring-border"
              />
            )}
            <Icon aria-hidden className="size-3.5 shrink-0" />
            {option.label}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
