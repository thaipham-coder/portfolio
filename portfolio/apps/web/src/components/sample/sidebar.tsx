'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { LayoutGrid, PanelLeft, PanelLeftOpen, Plus, X } from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@thaipham-coder/ui/components/avatar';
import { Button } from '@thaipham-coder/ui/components/button';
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
import { Mark } from '@/components/agent/mark';
import { useAgentConsole } from '@/components/agent/use-agent-console';
import type { ShellMode } from '@/components/mode-switch';
import { ThemeSwitch } from '@/components/theme-switch';
import { ThemeToggle } from '@/components/theme-toggle';
import { profile } from '@/data/profile';
import { SITE, SITE_SECTIONS, type SiteSectionId, type SocialIcon } from '@/data/site';
import {
  FacebookIcon,
  GithubIcon,
  LinkedinIcon,
  XIcon,
} from './brand-icons';
import { SampleModeSwitch } from './mode-switch';

const RAIL_SPRING = { type: 'spring', bounce: 0.18, duration: 0.5 } as const;

const SOCIAL_ICONS: Record<SocialIcon, typeof GithubIcon> = {
  github: GithubIcon,
  x: XIcon,
  linkedin: LinkedinIcon,
  facebook: FacebookIcon,
};

/** One role at a time on a single line, sliding up with a soft blur. */
function RotatingRole() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % SITE.roles.length), 2800);
    return () => clearInterval(timer);
  }, []);

  return (
    <span
      title={profile.role}
      className="relative block h-4 overflow-hidden text-xs leading-4 text-muted-foreground"
    >
      <span className="sr-only">{profile.role}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={index}
          aria-hidden
          initial={{ y: '110%', opacity: 0, filter: 'blur(3px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: '-110%', opacity: 0, filter: 'blur(3px)' }}
          transition={{ type: 'spring', bounce: 0.15, duration: 0.6 }}
          className="block truncate"
        >
          {SITE.roles[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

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
          layoutId="sample-rail-pill"
          transition={reduceMotion ? { duration: 0 } : RAIL_SPRING}
          className="absolute inset-0 -z-10 rounded-lg bg-surface shadow-sm ring-1 ring-border"
        />
      )}
      {children}
    </Button>
  );
}

/** Icon rail shown when the desktop sidebar is collapsed. */
function SampleRail({
  mode,
  onModeChange,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
}) {
  const { toggleSidebar } = useSidebar();
  const { newChat } = useAgentConsole();

  return (
    <div
      data-testid="sample-sidebar-rail"
      className="flex h-full w-16 flex-col items-center gap-1 py-3"
    >
      <Button type="button" variant="ghost" size="icon" aria-label="Mở rộng sidebar" onClick={toggleSidebar}>
        <PanelLeftOpen />
      </Button>
      <Separator className="my-1 data-horizontal:w-8" />
      <LayoutGroup id="sample-rail-mode">
        <RailModeButton active={mode === 'agent'} label="Trợ lý" onClick={() => onModeChange('agent')}>
          <Mark className="size-4" />
        </RailModeButton>
        <RailModeButton active={mode === 'page'} label="Trang" onClick={() => onModeChange('page')}>
          <LayoutGrid />
        </RailModeButton>
      </LayoutGroup>
      {mode === 'agent' && (
        <Button type="button" variant="ghost" size="icon" aria-label="Cuộc trò chuyện mới" onClick={newChat}>
          <Plus />
        </Button>
      )}
      <div className="flex-1" />
      <ThemeToggle />
      <Avatar className="mt-1 size-8">
        <AvatarImage src={SITE.avatar} alt="" />
        <AvatarFallback>PT</AvatarFallback>
      </Avatar>
    </div>
  );
}

/** "Trong trang này": reports the active section and navigates on click. */
export function SampleSectionList({
  activeSection,
  onNavigate,
}: {
  activeSection: SiteSectionId;
  onNavigate: (id: SiteSectionId) => void;
}) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Trong trang này</SidebarGroupLabel>
      <SidebarMenu>
        {SITE_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <SidebarMenuItem key={section.id}>
              <SidebarMenuButton
                isActive={activeSection === section.id}
                onClick={() => onNavigate(section.id)}
              >
                <Icon />
                <span>{section.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}

/** Chat sessions: start a new one, switch between them, or delete one. */
export function SampleSessionsList() {
  const { sessions, activeId, newChat, selectChat, deleteChat } = useAgentConsole();

  return (
    <>
      <SidebarGroup>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={newChat}>
              <Plus />
              <span>Cuộc trò chuyện mới</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel>Lịch sử trò chuyện</SidebarGroupLabel>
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

/**
 * The site's navigation surface: identity, mode switch, the contextual list
 * (assistant sessions or page sections), socials and theme. The shadcn Sidebar
 * owns the mobile sheet and the icon collapse.
 */
export function SampleSidebar({
  mode,
  onModeChange,
  activeSection,
  onNavigate,
}: {
  mode: ShellMode;
  onModeChange: (mode: ShellMode) => void;
  activeSection: SiteSectionId;
  onNavigate: (id: SiteSectionId) => void;
}) {
  const { isMobile, state, toggleSidebar, setOpenMobile } = useSidebar();

  return (
    <SidebarRoot variant="inset" collapsible="icon">
      {!isMobile && state === 'collapsed' ? (
        <SampleRail mode={mode} onModeChange={onModeChange} />
      ) : (
        <>
          <SidebarHeader>
            <div className="flex items-center gap-2.5 px-1 pt-1 pb-2 select-none">
              <Avatar className="size-9 ring-1 ring-border">
                <AvatarImage src={SITE.avatar} alt="" />
                <AvatarFallback>PT</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                <p className="truncate text-sm leading-5 font-medium">{profile.name}</p>
                <RotatingRole />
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
              <LayoutGroup id="sample-sidebar-mode">
                <SampleModeSwitch mode={mode} onChange={onModeChange} />
              </LayoutGroup>
            </div>
          </SidebarHeader>

          <SidebarContent>
            {mode === 'agent' ? (
              <SampleSessionsList />
            ) : (
              <SampleSectionList
                activeSection={activeSection}
                onNavigate={(id) => {
                  onNavigate(id);
                  // On mobile the sidebar is a modal sheet: close it so the
                  // section it scrolled to is not hidden behind the sheet.
                  if (isMobile) setOpenMobile(false);
                }}
              />
            )}
          </SidebarContent>

          <SidebarFooter>
            <div className="flex items-center gap-0.5">
              {SITE.socials.map(({ href, label, icon }) => {
                const Icon = SOCIAL_ICONS[icon];
                return (
                  <Button
                    key={label}
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={label}
                    onClick={() => window.open(href, '_blank', 'noopener,noreferrer')}
                  >
                    <Icon />
                  </Button>
                );
              })}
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
