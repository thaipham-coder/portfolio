'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import type { Post } from '@thaipham-coder/blog';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@thaipham-coder/ui/components/avatar';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@thaipham-coder/ui/components/sidebar';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';
import type { ShellMode } from '@/components/mode-switch';
import { ThemeToggle } from '@/components/theme-toggle';
import type { Profile } from '@/data/profile';
import { SITE, type SiteSectionId } from '@/data/site';
import { SampleAgentConsole } from './agent/console';
import { SampleBookingSheet } from './booking-sheet';
import { ease } from './motion';
import { SampleModeSwitch } from './mode-switch';
import { SamplePageView } from './page-view';
import { SampleSidebar } from './sidebar';

/**
 * Temporary shell that dresses the site like the sample repo while keeping the
 * app's own agent (model, tools, data) and shadcn components. The page view
 * stays mounted while the agent is open, like the default shell, so page state
 * survives a mode switch.
 */
export function SampleAppShell({ profile, posts }: { profile: Profile; posts: Post[] }) {
  const [mode, setMode] = useState<ShellMode>('agent');
  const [activeSection, setActiveSection] = useState<SiteSectionId>('about');
  const [focusTick, setFocusTick] = useState(0);
  const pendingSection = useRef<SiteSectionId | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  // Scroll after the mode switch has rendered the content, then clear the
  // pending target so a later re-render does not scroll again.
  useEffect(() => {
    if (mode !== 'page') return;
    const target = pendingSection.current;
    if (target === null) return;
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    pendingSection.current = null;
  }, [mode, focusTick]);

  const navigate = (section: SiteSectionId) => {
    pendingSection.current = section;
    setMode('page');
    setFocusTick((tick) => tick + 1);
  };

  const shown = { opacity: 1, filter: 'blur(0px)', scale: 1 };
  const hidden = { opacity: 0, filter: 'blur(8px)', scale: 0.99 };
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.3, ease };

  return (
    <AgentConsoleProvider
      profile={profile}
      posts={posts}
      onOpenBooking={() => setBookingOpen(true)}
    >
      <SidebarProvider
        className="h-dvh overflow-hidden"
        style={{ '--sidebar-width': '17rem' } as CSSProperties}
      >
        <SampleSidebar
          mode={mode}
          onModeChange={setMode}
          activeSection={activeSection}
          onNavigate={navigate}
        />

        <SidebarInset className="relative min-w-0 overflow-hidden bg-surface md:border md:border-border">
          {/* Mobile top bar; the sidebar is the navigation surface from md up. */}
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 md:hidden">
            <SidebarTrigger aria-label="Mở menu" />
            <Avatar className="size-7 ring-1 ring-border">
              <AvatarImage src={SITE.avatar} alt="" />
              <AvatarFallback>PT</AvatarFallback>
            </Avatar>
            <span className="hidden min-w-0 flex-1 truncate text-sm font-medium min-[400px]:inline">
              {SITE.firstName}
            </span>
            <div className="ml-auto">
              <ThemeToggle />
            </div>
            <div className="w-[164px]">
              <LayoutGroup id="sample-header-mode">
                <SampleModeSwitch mode={mode} onChange={setMode} />
              </LayoutGroup>
            </div>
          </header>

          <motion.div
            data-page-content
            inert={mode === 'agent' ? true : undefined}
            animate={mode === 'page' ? shown : hidden}
            initial={false}
            transition={transition}
            className="flex min-h-0 flex-1 flex-col"
          >
            <SamplePageView
              posts={posts}
              onSectionChange={setActiveSection}
              onAskAgent={() => setMode('agent')}
              onOpenBooking={() => setBookingOpen(true)}
            />
          </motion.div>

          {/* Both surfaces stay mounted and cross-fade: unmounting the agent on a
              mode switch used to remount its composer, which then re-focused itself
              from a stale focus token. */}
          <motion.div
            data-agent-surface
            inert={mode !== 'agent' ? true : undefined}
            animate={mode === 'agent' ? shown : hidden}
            initial={false}
            transition={transition}
            className={`absolute inset-0 top-14 overflow-hidden bg-surface md:top-0 ${mode !== 'agent' ? 'pointer-events-none' : ''}`}
          >
            <SampleAgentConsole />
          </motion.div>
        </SidebarInset>
      </SidebarProvider>

      <SampleBookingSheet open={bookingOpen} onOpenChange={setBookingOpen} />
    </AgentConsoleProvider>
  );
}
