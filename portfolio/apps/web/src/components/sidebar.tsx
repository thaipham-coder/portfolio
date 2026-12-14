'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, Plus, X } from 'lucide-react';
import { NAV_ITEMS } from '@/lib/navigation';
import { SECTIONS } from '@/lib/sections';
import { useAgentConsole } from './agent/use-agent-console';
import { ModeSwitch, type ShellMode } from './mode-switch';

const SPRING = { type: 'spring', bounce: 0, duration: 0.45 } as const;

const iconButton =
  'grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';

const railButton =
  'relative grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';

/** Desktop sidebar: a 64px icon rail when collapsed, a 272px panel otherwise. */
export function Sidebar({
  mode,
  onModeChange,
  collapsed,
  onCollapse,
  onClose,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
  collapsed: boolean;
  onCollapse: () => void;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.aside
      data-testid="sidebar"
      data-collapsed={collapsed}
      initial={false}
      animate={{ width: collapsed ? 64 : 272 }}
      transition={reduceMotion ? { duration: 0 } : SPRING}
      className="hidden shrink-0 overflow-hidden border-r border-border bg-surface/40 md:block"
    >
      {collapsed ? (
        <SidebarRail mode={mode} onModeChange={onModeChange} onExpand={onCollapse} />
      ) : (
        <SidebarPanel
          mode={mode}
          onModeChange={onModeChange}
          onCollapse={onCollapse}
          onClose={onClose}
        />
      )}
    </motion.aside>
  );
}

/** Panel shared by the desktop sidebar and the mobile drawer. */
export function SidebarPanel({
  mode,
  onModeChange,
  onCollapse,
  onClose,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
  onCollapse?: () => void;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const sections = SECTIONS[pathname];

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex items-center gap-2 px-3 py-3">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">Phạm Hồng Thái</span>
        {onCollapse ? (
          <button type="button" aria-label="Thu gọn sidebar" className={iconButton} onClick={onCollapse}>
            <ChevronLeft className="size-4" />
          </button>
        ) : onClose ? (
          <button type="button" aria-label="Đóng menu" className={iconButton} onClick={onClose}>
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <div className="px-3 pb-3">
        <LayoutGroup id="sidebar-mode">
          <ModeSwitch mode={mode} onChange={onModeChange} />
        </LayoutGroup>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2">
        {mode === 'agent' ? (
          <SessionsList />
        ) : sections ? (
          <nav aria-label="Trong trang này">
            <p className="px-2.5 pt-2 pb-1.5 text-xs font-medium text-subtle">On this page</p>
            <ul className="space-y-0.5">
              {sections.map((section) => (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById(section.id)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {section.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>

      <nav aria-label="Điều hướng trang" className="border-t border-border px-2 py-2">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Agent sessions: start a new chat, switch between chats, or delete one. */
export function SessionsList() {
  const { sessions, activeId, newChat, selectChat, deleteChat } = useAgentConsole();

  return (
    <div className="space-y-0.5">
      <button
        type="button"
        onClick={newChat}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-muted"
      >
        <Plus className="size-4 text-muted-foreground" />
        New chat
      </button>
      <p className="px-2.5 pt-2 pb-1.5 text-xs font-medium text-subtle">Recent</p>
      {sessions.length === 0 ? (
        <p className="px-2.5 py-1.5 text-sm text-muted-foreground">Chưa có hội thoại.</p>
      ) : (
        <ul className="space-y-0.5">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-center gap-1">
              <button
                type="button"
                aria-current={session.id === activeId ? 'true' : undefined}
                onClick={() => selectChat(session.id)}
                className={`min-w-0 flex-1 truncate rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted ${
                  session.id === activeId
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {session.title}
              </button>
              <button
                type="button"
                aria-label={`Xóa ${session.title}`}
                onClick={() => deleteChat(session.id)}
                className={iconButton}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Collapsed desktop sidebar: mode icons plus expand and new-chat actions. */
export function SidebarRail({
  mode,
  onModeChange,
  onExpand,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
  onExpand: () => void;
}) {
  const { newChat } = useAgentConsole();

  return (
    <div className="flex h-full w-16 flex-col items-center gap-1 py-3">
      <button type="button" aria-label="Mở rộng sidebar" className={railButton} onClick={onExpand}>
        <ChevronLeft className="size-4 rotate-180" />
      </button>
      <div className="my-2 h-px w-6 bg-border" />
      {(['agent', 'page'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-label={option === 'agent' ? 'Chế độ Agent' : 'Chế độ Trang'}
          aria-pressed={mode === option}
          onClick={() => onModeChange(option)}
          className={`${railButton} ${mode === option ? 'bg-muted text-foreground' : ''}`}
        >
          {option === 'agent' ? 'A' : 'T'}
        </button>
      ))}
      {mode === 'agent' && (
        <button type="button" aria-label="New chat" className={railButton} onClick={newChat}>
          <Plus className="size-4" />
        </button>
      )}
    </div>
  );
}

/** Off-canvas sidebar for small screens; AppShell mounts it while open. */
export function MobileDrawer({
  mode,
  onModeChange,
  onClose,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
  onClose: () => void;
}) {
  return (
    <div data-testid="mobile-drawer" className="fixed inset-0 z-50 md:hidden">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-foreground/20 backdrop-blur-[2px]"
      />
      <motion.div
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
        className="absolute inset-y-0 left-0 w-[84%] max-w-[300px] border-r border-border bg-background shadow-2xl"
      >
        <SidebarPanel mode={mode} onModeChange={onModeChange} onClose={onClose} />
      </motion.div>
    </div>
  );
}
