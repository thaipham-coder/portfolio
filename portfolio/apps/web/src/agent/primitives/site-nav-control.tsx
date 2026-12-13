'use client';

import { definePrimitive } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';
import { SITE_NAV_REF, externalUrl, isRouteHref, type NavItem } from '@/lib/navigation';

interface SiteNavOptions {
  href?: string;
  items?: readonly NavItem[];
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
    onNavigate: 'callback',
    onOpenExternal: 'callback',
  },
  state: (options: SiteNavOptions) => ({
    href: options.href ?? '/',
    items: options.items ?? [],
  }),
  sync: (options: SiteNavOptions) => ({
    ...(options.href === undefined ? {} : { href: options.href }),
    ...(options.items === undefined ? {} : { items: options.items }),
  }),
  api: (context) => ({
    navigate: (href: string) => {
      if (!isRouteHref(href)) {
        throw new Error(`Invalid route: ${href}`);
      }
      context.options().onNavigate?.(href);
    },
    openExternal: (name: string) => {
      const url = externalUrl(name);
      if (url === null) {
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
  onNavigate,
  onOpenExternal,
}: SiteNavControlProps) {
  return (
    <parts.Root
      className="sr-only"
      aria-label={SITE_NAV_REF}
      href={href}
      items={items}
      onNavigate={onNavigate}
      onOpenExternal={onOpenExternal}
    >
      <span>{items.map((item) => item.label).join(', ')}</span>
    </parts.Root>
  );
}
