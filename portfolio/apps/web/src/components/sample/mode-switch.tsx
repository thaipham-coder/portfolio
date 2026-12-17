'use client';

import { motion, useReducedMotion } from 'motion/react';
import { LayoutGrid } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@thaipham-coder/ui/components/toggle-group';
import { Mark } from '@/components/agent/mark';

/** The shell has two views: the assistant surface and the regular page. */
export type ShellMode = 'agent' | 'page';

const SPRING = { type: 'spring', bounce: 0.18, duration: 0.5 } as const;

/** Agent/Trang switch with the sample's icons; labels stay the app's own. */
export function SampleModeSwitch({
  mode,
  onChange,
}: {
  mode: ShellMode;
  onChange: (mode: ShellMode) => void;
}) {
  const reduceMotion = useReducedMotion();
  const options = [
    { id: 'agent' as const, label: 'Trợ lý', Icon: Mark },
    { id: 'page' as const, label: 'Trang', Icon: LayoutGrid },
  ];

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
      {options.map(({ id, label, Icon }) => {
        const active = mode === id;
        return (
          <ToggleGroupItem
            key={id}
            value={id}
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
            <span aria-hidden>
              <Icon className="size-3.5" />
            </span>
            {label}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
