'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { SiteNavControl } from '@/agent/primitives/site-nav-control';
import { getMeetingUrl, subscribeMeetingUrl } from '@/lib/meeting-url';
import type { NavItem } from '@/lib/navigation';

const getServerMeetingUrl = () => null;

/**
 * Connects the `site-nav` primitive to the App Router: prefetches every
 * static destination once mounted, pushes validated routes, and opens
 * external links in a new tab.
 */
export function SiteNavBridge({ items }: { items: readonly NavItem[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const meetingUrl = useSyncExternalStore(
    subscribeMeetingUrl,
    getMeetingUrl,
    getServerMeetingUrl,
  );

  useEffect(() => {
    for (const item of items) {
      router.prefetch(item.href);
    }
  }, [items, router]);

  return (
    <SiteNavControl
      href={pathname}
      items={items}
      meetingUrl={meetingUrl}
      onNavigate={(href) => router.push(href)}
      onOpenExternal={(url) => window.open(url, '_blank', 'noopener,noreferrer')}
    />
  );
}
