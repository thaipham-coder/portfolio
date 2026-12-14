'use client';

import { useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Container } from '@thaipham-coder/ui/components/Container';
import { SidebarInset, SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import { AgentConsole } from './agent-console';
import { AgentConsoleProvider, useAgentConsole } from './agent/use-agent-console';
import { Sidebar } from './sidebar';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import { ThemeToggle } from './theme-toggle';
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
 * Dual-mode shell: agent-first on `/`, regular page elsewhere. The page
 * content stays mounted in agent mode (hidden + inert) so primitives and
 * scroll position survive a mode switch.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mode, setMode] = useState<ShellMode>(() => (pathname === '/' ? 'agent' : 'page'));
  const [modePathname, setModePathname] = useState(pathname);

  // Route changes reset the view mode. Adjusting state during render
  // (guarded by the previous pathname) is the documented alternative to an
  // effect that only mirrors props into state.
  if (modePathname !== pathname) {
    setModePathname(pathname);
    setMode(pathname === '/' ? 'agent' : 'page');
  }

  return (
    <AgentConsoleProvider>
      <SidebarProvider className="h-dvh overflow-hidden">
        <Sidebar mode={mode} onModeChange={setMode} />
        <SidebarInset className="relative min-w-0 overflow-y-auto bg-surface md:border md:border-border">
          <SiteHeader mode={mode} onModeChange={setMode} />
          <div className="absolute top-3 right-3 z-30 hidden rounded-xl border border-border bg-surface/80 p-0.5 shadow-sm backdrop-blur md:block">
            <ThemeToggle />
          </div>
          <div
            data-page-content
            hidden={mode === 'agent'}
            inert={mode === 'agent' ? true : undefined}
            className="flex flex-1 flex-col"
          >
            <Container className="flex-1">{children}</Container>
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
