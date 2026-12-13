'use client';

import { definePrimitive } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';
import { SITE_NAV_REF, externalUrl, isRouteHref, type NavItem } from '@/lib/navigation';

interface SiteNavOptions {
  href?: string;
  items?: readonly NavItem[];
  meetingUrl?: string | null;
  onNavigate?: (href: string) => void;
  onOpenExternal?: (url: string) => void;
}

/**
 * The navigation surface of the agent bridge: destinations and external links
 * as data, driven only by the `navigate` and `openExternal` actions. The root
 * is a screen-reader-only landmark; nothing in it is operable by pointer.
 */
const siteNavPrimitive = definePrimitive({
  name: 'site-nav',
  label: SITE_NAV_REF,
  options: {
    href: 'string',
    items: 'value',
    meetingUrl: 'value',
    onNavigate: 'callback',
    onOpenExternal: 'callback',
  },
  state: (options: SiteNavOptions) => ({
    href: options.href ?? '/',
    items: options.items ?? [],
    meetingUrl: options.meetingUrl ?? null,
  }),
  sync: (options: SiteNavOptions) => ({
    ...(options.href === undefined ? {} : { href: options.href }),
    ...(options.items === undefined ? {} : { items: options.items }),
    ...(options.meetingUrl === undefined ? {} : { meetingUrl: options.meetingUrl }),
  }),
  api: (context) => ({
    navigate: (href: string) => {
      if (!isRouteHref(href)) {
        throw new Error(`Invalid route: ${href}`);
      }
      context.options().onNavigate?.(href);
    },
    openExternal: (name: string) => {
      // `meeting` has no static URL: it is whatever the last booking returned.
      const url =
        name === 'meeting' ? context.store.get().meetingUrl : externalUrl(name);
      if (url === null || url === undefined) {
        throw new Error(`Unknown external link: ${name}`);
      }
      context.options().onOpenExternal?.(url);
    },
  }),
  slots: (slot) => ({
    root: slot({ role: 'navigation' }),
  }),
  agent: { actions: ['navigate', 'openExternal'] },
});

const parts = createParts(siteNavPrimitive, { root: 'nav' });

export interface SiteNavControlProps {
  href: string;
  items: readonly NavItem[];
  /** Meeting link of the last booking; `/open meeting` opens it when set. */
  meetingUrl?: string | null;
  onNavigate: (href: string) => void;
  onOpenExternal: (url: string) => void;
}

/**
 * Wraps the site's destination catalog so the agent bridge can navigate it.
 * The root holds text only: no link and no button is reachable by mouse.
 */
export function SiteNavControl({
  href,
  items,
  meetingUrl,
  onNavigate,
  onOpenExternal,
}: SiteNavControlProps) {
  return (
    <parts.Root
      className="sr-only"
      aria-label={SITE_NAV_REF}
      data-agent-ref={SITE_NAV_REF}
      href={href}
      items={items}
      meetingUrl={meetingUrl}
      onNavigate={onNavigate}
      onOpenExternal={onOpenExternal}
    >
      <span>{items.map((item) => item.label).join(', ')}</span>
    </parts.Root>
  );
}
