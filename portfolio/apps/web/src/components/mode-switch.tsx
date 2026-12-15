'use client';

import { ToggleGroup, ToggleGroupItem } from '@thaipham-coder/ui/components/toggle-group';
import { motion, useReducedMotion } from 'motion/react';

/** The shell has two views: the agent surface and the regular page. */
export type ShellMode = 'agent' | 'page';

const OPTIONS = [
  { id: 'agent', label: 'Agent' },
  { id: 'page', label: 'Trang' },
] as const;

const SPRING = { type: 'spring', bounce: 0.18, duration: 0.5 } as const;

/**
 * Agent/Trang switch. The moving pill is scoped by the caller's
 * `LayoutGroup`, so the header and the sidebar never animate into each other.
 */
export function ModeSwitch({
  mode,
  onChange,
}: {
  mode: ShellMode;
  onChange: (mode: ShellMode) => void;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <ToggleGroup
      aria-label="Chế độ xem"
      value={[mode]}
      onValueChange={(next) => {
        const picked = next[0];
        // Bấm lại item đang chọn trả về []: giữ nguyên mode, đừng để pill biến mất.
        if (picked === 'agent' || picked === 'page') onChange(picked);
      }}
      className="relative grid w-full grid-cols-2 rounded-xl bg-muted p-1 text-[13px]"
    >
      {OPTIONS.map((option) => {
        const active = mode === option.id;
        return (
          <ToggleGroupItem
            key={option.id}
            value={option.id}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {active && (
              <motion.span
                layoutId="mode-pill"
                transition={reduceMotion ? { duration: 0 } : SPRING}
                className="absolute inset-0 -z-10 rounded-lg bg-surface shadow-sm ring-1 ring-border"
              />
            )}
            {option.label}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
