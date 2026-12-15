'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  Briefcase,
  CalendarDays,
  CircleHelp,
  House,
  LayoutGrid,
  NotebookPen,
  PanelLeft,
  PanelLeftOpen,
  Plus,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@thaipham-coder/ui/components/avatar';
import { Button, buttonVariants } from '@thaipham-coder/ui/components/button';
import { Separator } from '@thaipham-coder/ui/components/separator';
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@thaipham-coder/ui/components/sidebar';
import { profile } from '@/data/profile';
import { EXTERNAL_LINKS, NAV_ITEMS } from '@/lib/navigation';
import { SECTIONS } from '@/lib/sections';
import { Mark } from './agent/mark';
import { useAgentConsole } from './agent/use-agent-console';
import { GithubIcon, NotionIcon } from './brand-icons';
import { ModeSwitch, type ShellMode } from './mode-switch';
import { ThemeSwitch } from './theme-switch';
import { ThemeToggle } from './theme-toggle';

/** Icons for the route nav; kept here so `navigation.ts` stays plain data. */
const NAV_ICONS: Record<string, LucideIcon> = {
  '/': House,
  '/experience': Briefcase,
  '/blog': NotebookPen,
  '/book': CalendarDays,
  '/how-it-works': CircleHelp,
};

const RAIL_SPRING = { type: 'spring', bounce: 0.18, duration: 0.5 } as const;

/**
 * The shell's navigation surface: identity, mode switch, the contextual list
 * (agent sessions or page sections), route nav, social links and theme.
 * The shadcn Sidebar owns the mobile sheet and the icon collapse.
 */
export function Sidebar({
  mode,
  onModeChange,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
}) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile, state, toggleSidebar } = useSidebar();

  // The mobile drawer is modal: close it when the route changes so the
  // destination page isn't left covered (and inert) behind it.
  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  return (
    <SidebarRoot variant="inset" collapsible="icon">
      {!isMobile && state === 'collapsed' ? (
        <SidebarRailContent mode={mode} onModeChange={onModeChange} />
      ) : (
        <>
          <SidebarHeader>
            <div className="flex items-center gap-2">
              <Avatar>
                <AvatarFallback>PT</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                <p className="truncate text-sm font-medium">{profile.name}</p>
                <p className="truncate text-xs text-muted-foreground">{profile.role}</p>
              </div>
              {!isMobile && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Thu gọn sidebar"
                  onClick={toggleSidebar}
                  className="group-data-[collapsible=icon]:hidden"
                >
                  <PanelLeft />
                </Button>
              )}
            </div>
            <div className="group-data-[collapsible=icon]:hidden">
              <LayoutGroup id="sidebar-mode">
                <ModeSwitch mode={mode} onChange={onModeChange} />
              </LayoutGroup>
            </div>
          </SidebarHeader>

          <SidebarContent>{mode === 'agent' ? <SessionsList /> : <SectionList />}</SidebarContent>

          <SidebarFooter>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const Icon = NAV_ICONS[item.href] ?? CircleHelp;
                const active =
                  item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton render={<Link href={item.href} />} isActive={active}>
                      <Icon aria-hidden />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
            <Separator />
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="GitHub"
                onClick={() => window.open(EXTERNAL_LINKS.github, '_blank', 'noopener,noreferrer')}
              >
                <GithubIcon />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Notion"
                onClick={() => window.open(EXTERNAL_LINKS.notion, '_blank', 'noopener,noreferrer')}
              >
                <NotionIcon />
              </Button>
            </div>
            <div className="group-data-[collapsible=icon]:hidden">
              <ThemeSwitch />
            </div>
            <p className="px-2 pt-1 text-[11px] leading-relaxed text-subtle">
              Giao diện xây dựng bởi{' '}
              <a
                href="https://ui.shadcn.com"
                target="_blank"
                rel="noreferrer"
                className="underline-offset-2 hover:text-foreground hover:underline"
              >
                shadcn/ui
              </a>{' '}
              và{' '}
              <a
                href="https://vercel.com"
                target="_blank"
                rel="noreferrer"
                className="underline-offset-2 hover:text-foreground hover:underline"
              >
                Vercel
              </a>
            </p>
          </SidebarFooter>
        </>
      )}
    </SidebarRoot>
  );
}

/**
 * One icon-only mode button in the rail. `z-10` makes the button a stacking
 * context, so the pill (`-z-10`) paints above the sidebar background instead of
 * behind it.
 */
function RailModeButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className="relative z-10"
    >
      {active && (
        <motion.span
          layoutId="rail-pill"
          transition={reduceMotion ? { duration: 0 } : RAIL_SPRING}
          className="absolute inset-0 -z-10 rounded-lg bg-surface shadow-sm ring-1 ring-border"
        />
      )}
      {children}
    </Button>
  );
}

/**
 * The 64px rail shown instead of the panel when the sidebar is collapsed:
 * the controls the panel would otherwise hide (mode, new chat, links, theme,
 * avatar), stacked icon-only.
 */
export function SidebarRailContent({
  mode,
  onModeChange,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
}) {
  const { toggleSidebar } = useSidebar();
  const { newChat } = useAgentConsole();

  return (
    <div data-testid="sidebar-rail" className="flex h-full w-16 flex-col items-center gap-1 py-3">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Mở rộng sidebar"
        onClick={toggleSidebar}
      >
        <PanelLeftOpen />
      </Button>
      <Separator className="my-1 data-horizontal:w-8" />
      <LayoutGroup id="rail-mode">
        <RailModeButton
          active={mode === 'agent'}
          label="Agent"
          onClick={() => onModeChange('agent')}
        >
          <Mark className="size-4" />
        </RailModeButton>
        <RailModeButton
          active={mode === 'page'}
          label="Trang"
          onClick={() => onModeChange('page')}
        >
          <LayoutGrid />
        </RailModeButton>
      </LayoutGroup>
      {mode === 'agent' && (
        <Button type="button" variant="ghost" size="icon" aria-label="New chat" onClick={newChat}>
          <Plus />
        </Button>
      )}
      <div className="flex-1" />
      <Link href="/blog" aria-label="Blog" className={buttonVariants({ variant: 'ghost', size: 'icon' })}>
        <NotebookPen />
      </Link>
      <ThemeToggle />
      <Avatar className="mt-1">
        <AvatarFallback>PT</AvatarFallback>
      </Avatar>
    </div>
  );
}

/** Sections of the current page: scrolls to the matching anchor. */
export function SectionList() {
  const pathname = usePathname();
  const sections = SECTIONS[pathname];

  if (!sections) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>On this page</SidebarGroupLabel>
      <SidebarMenu>
        {sections.map((section) => (
          <SidebarMenuItem key={section.id}>
            <SidebarMenuButton
              onClick={() =>
                document
                  .getElementById(section.id)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            >
              <span>{section.label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

/** Agent sessions: start a new chat, switch between chats, or delete one. */
export function SessionsList() {
  const { sessions, activeId, newChat, selectChat, deleteChat } = useAgentConsole();

  return (
    <>
      <SidebarGroup>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={newChat}>
              <Plus />
              <span>New chat</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel>Recent</SidebarGroupLabel>
        <SidebarMenu>
          {sessions.map((session) => (
            <SidebarMenuItem key={session.id}>
              <SidebarMenuButton
                isActive={session.id === activeId}
                onClick={() => selectChat(session.id)}
              >
                <span>{session.title}</span>
              </SidebarMenuButton>
              <SidebarMenuAction
                aria-label={`Xóa ${session.title}`}
                onClick={() => deleteChat(session.id)}
              >
                <X />
              </SidebarMenuAction>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        {sessions.length === 0 ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">Chưa có hội thoại.</p>
        ) : null}
      </SidebarGroup>
    </>
  );
}
