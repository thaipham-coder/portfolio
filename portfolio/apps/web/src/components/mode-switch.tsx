'use client';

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
    <div
      role="tablist"
      aria-label="Chế độ xem"
      className="relative grid grid-cols-2 rounded-xl bg-muted p-1 text-[13px]"
    >
      {OPTIONS.map((option) => {
        const active = mode === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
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
          </button>
        );
      })}
    </div>
  );
}
