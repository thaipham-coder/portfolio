'use client';

import { LayoutGroup } from 'motion/react';
import { SidebarTrigger } from '@thaipham-coder/ui/components/sidebar';
import { ModeSwitch, type ShellMode } from './mode-switch';
import { ThemeToggle } from './theme-toggle';

/**
 * Top bar, mobile only: the sidebar is the navigation surface from `md` up.
 * It carries the drawer trigger, identity, theme and the mode switch.
 */
export function SiteHeader({
  mode,
  onModeChange,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 md:hidden">
      <SidebarTrigger aria-label="Mở menu" />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">Phạm Hồng Thái</span>
      <ThemeToggle />
      <div className="w-[164px]">
        <LayoutGroup id="header-mode">
          <ModeSwitch mode={mode} onChange={onModeChange} />
        </LayoutGroup>
      </div>
    </header>
  );
}
