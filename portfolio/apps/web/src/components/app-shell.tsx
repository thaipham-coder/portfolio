'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Container } from '@thaipham-coder/ui/components/Container';
import { SidebarInset, SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import type { Post } from '@thaipham-coder/blog';
import { TEMPORARY_SAMPLE } from '@/config/temporary-sample';
import type { Profile } from '@/data/profile';
import { isSectionId, parseDetailKey, type SectionId } from '@/lib/sections';
import { AgentConsole } from './agent-console';
import { AgentConsoleProvider, useAgentConsole } from './agent/use-agent-console';
import { ContentView } from './content-view';
import { SampleAppShell } from './sample/app-shell';
import { Sidebar } from './sidebar';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import type { ShellMode } from './mode-switch';

/** Footer wired to the console: show the agent surface, then focus its prompt. */
function PageFooter({ onShowAgent }: { onShowAgent: () => void }) {
  const { focusPrompt } = useAgentConsole();
  return (
    <SiteFooter
      onAskAgent={() => {
        onShowAgent();
        focusPrompt();
      }}
    />
  );
}

/**
 * Dual-mode shell: agent-first, with the single content view behind it. The
 * page content stays mounted in agent mode (hidden + inert) so page state and
 * scroll position survive a mode switch.
 */
function DefaultAppShell({ profile, posts }: { profile: Profile; posts: Post[] }) {
  const [mode, setMode] = useState<ShellMode>('agent');
  const [activeSection, setActiveSection] = useState<SectionId>('about');
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const pendingFocus = useRef<SectionId | null>(null);

  const navigate = useCallback((section: string, detail?: string) => {
    if (!isSectionId(section)) return;
    pendingFocus.current = section;
    setMode('page');
    setDetailKey(detail ?? null);
    setFocusTick((tick) => tick + 1);
  }, []);

  // Scroll after the mode switch has rendered the content, then clear the
  // pending target so a later re-render does not scroll again.
  useEffect(() => {
    if (mode !== 'page') return;
    const target = pendingFocus.current;
    if (target === null) return;
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    pendingFocus.current = null;
  }, [mode, focusTick]);

  return (
    <AgentConsoleProvider
      profile={profile}
      posts={posts}
      onOpenBooking={() => navigate('book')}
    >
      <SidebarProvider className="h-dvh overflow-hidden">
        <Sidebar
          mode={mode}
          onModeChange={setMode}
          activeSection={activeSection}
          onNavigate={navigate}
        />
        <SidebarInset className="relative min-w-0 overflow-y-auto bg-surface md:border md:border-border">
          <SiteHeader mode={mode} onModeChange={setMode} />
          <div
            data-page-content
            hidden={mode === 'agent'}
            inert={mode === 'agent' ? true : undefined}
            className="flex flex-1 flex-col"
          >
            <Container className="flex-1">
              <ContentView
                profile={profile}
                posts={posts}
                detailKey={parseDetailKey(detailKey)}
                onSectionChange={setActiveSection}
              />
            </Container>
            <PageFooter onShowAgent={() => setMode('agent')} />
          </div>
          {mode === 'agent' ? (
            // Below the mobile header (`h-14`), full height from md up where the header is hidden.
            <div data-agent-surface className="absolute inset-0 top-14 overflow-y-auto p-4 md:top-0">
              <AgentConsole />
            </div>
          ) : null}
        </SidebarInset>
      </SidebarProvider>
    </AgentConsoleProvider>
  );
}

export interface AppShellProps {
  profile: Profile;
  posts: Post[];
  /** 'sample' dresses the site like the sample repo; 'default' is the app's own shell. */
  presentation?: 'sample' | 'default';
}

/**
 * Presentation dispatcher: the temporary sample surface or the app's own
 * shell. The flag lives in `config/temporary-sample.ts`; tests pass
 * `presentation` explicitly.
 */
export function AppShell({
  profile,
  posts,
  presentation = TEMPORARY_SAMPLE ? 'sample' : 'default',
}: AppShellProps) {
  if (presentation === 'sample') return <SampleAppShell profile={profile} posts={posts} />;
  return <DefaultAppShell profile={profile} posts={posts} />;
}
