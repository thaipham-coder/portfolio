'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGroup } from 'motion/react';
import { Code2, Notebook, PanelLeft, Plus, X } from 'lucide-react';
import { Avatar, AvatarFallback } from '@thaipham-coder/ui/components/avatar';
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
  SidebarRail,
  useSidebar,
} from '@thaipham-coder/ui/components/sidebar';
import { profile } from '@/data/profile';
import { EXTERNAL_LINKS, NAV_ITEMS } from '@/lib/navigation';
import { SECTIONS } from '@/lib/sections';
import { useAgentConsole } from './agent/use-agent-console';
import { ModeSwitch, type ShellMode } from './mode-switch';
import { ThemeSwitch } from './theme-switch';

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
  const { isMobile, setOpenMobile, toggleSidebar } = useSidebar();

  // The mobile drawer is modal: close it when the route changes so the
  // destination page isn't left covered (and inert) behind it.
  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  return (
    <SidebarRoot collapsible="icon">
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
          {NAV_ITEMS.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                render={<Link href={item.href} />}
                isActive={pathname === item.href}
              >
                <span>{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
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
            <Code2 />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Notion"
            onClick={() => window.open(EXTERNAL_LINKS.notion, '_blank', 'noopener,noreferrer')}
          >
            <Notebook />
          </Button>
        </div>
        <div className="group-data-[collapsible=icon]:hidden">
          <ThemeSwitch />
        </div>
      </SidebarFooter>

      <SidebarRail />
    </SidebarRoot>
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
