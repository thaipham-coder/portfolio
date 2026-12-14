'use client';

import Link from 'next/link';
import { LayoutGroup } from 'motion/react';
import { Menu } from 'lucide-react';
import { Button } from '@thaipham-coder/ui/components/button';
import { NAV_ITEMS } from '@/lib/navigation';
import { useMediaQuery } from '@/lib/use-media-query';
import { ModeSwitch, type ShellMode } from './mode-switch';
import { ThemeToggle } from './theme-toggle';

/**
 * Top bar, visible in both modes. Below `md` the mode switch moves into the
 * header because the sidebar is off-canvas there.
 */
export function SiteHeader({
  mode,
  onModeChange,
  onOpenMenu,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
  onOpenMenu: () => void;
}) {
  const isMobile = useMediaQuery('(max-width: 767px)');

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Mở menu"
        className="md:hidden"
        onClick={onOpenMenu}
      >
        <Menu />
      </Button>

      <Link href="/" className="truncate text-sm font-semibold tracking-tight">
        Phạm Hồng Thái
      </Link>

      <nav aria-label="Điều hướng chính" className="hidden items-center gap-0.5 md:flex">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1">
        {/* The sidebar owns the switch from md up; below md the header shows it. */}
        {isMobile && (
          <LayoutGroup id="header-mode">
            <ModeSwitch mode={mode} onChange={onModeChange} />
          </LayoutGroup>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}
