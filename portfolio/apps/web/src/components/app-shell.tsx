'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Container } from '@thaipham-coder/ui/components/Container';
import { AgentConsole } from './agent-console';
import { AgentConsoleProvider } from './agent/use-agent-console';
import { MobileDrawer, Sidebar } from './sidebar';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import type { ShellMode } from './mode-switch';

/**
 * Dual-mode shell: agent-first on `/`, regular page elsewhere. The page
 * content stays mounted in agent mode (hidden + inert) so primitives and
 * scroll position survive a mode switch.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mode, setMode] = useState<ShellMode>(() => (pathname === '/' ? 'agent' : 'page'));
  const [modePathname, setModePathname] = useState(pathname);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Route changes reset the view mode and dismiss the mobile drawer. Adjusting
  // state during render (guarded by the previous pathname) is the documented
  // alternative to an effect that only mirrors props into state.
  if (modePathname !== pathname) {
    setModePathname(pathname);
    setMode(pathname === '/' ? 'agent' : 'page');
    setMobileOpen(false);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setCollapsed((current) => !current);
      }
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <AgentConsoleProvider>
      <div className="flex h-dvh flex-col overflow-hidden bg-background">
        <SiteHeader
          mode={mode}
          onModeChange={setMode}
          onOpenMenu={() => setMobileOpen(true)}
        />
        <div className="flex min-h-0 flex-1">
          <Sidebar
            mode={mode}
            onModeChange={setMode}
            collapsed={collapsed}
            onCollapse={() => setCollapsed((current) => !current)}
            onClose={() => setMobileOpen(false)}
          />
          {mobileOpen && (
            <MobileDrawer
              mode={mode}
              onModeChange={setMode}
              onClose={() => setMobileOpen(false)}
            />
          )}
          <main className="relative flex min-w-0 flex-1 flex-col overflow-y-auto">
            <div
              data-page-content
              hidden={mode === 'agent'}
              inert={mode === 'agent' ? true : undefined}
              className="flex flex-1 flex-col"
            >
              <Container className="flex-1 pb-24">{children}</Container>
              <SiteFooter />
            </div>
            {mode === 'agent' ? (
              <div className="absolute inset-0 overflow-y-auto p-4">
                <AgentConsole variant="inline" />
              </div>
            ) : (
              <AgentConsole variant="sheet" />
            )}
          </main>
        </div>
      </div>
    </AgentConsoleProvider>
  );
}
