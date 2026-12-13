'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { SiteNavControl } from '@/agent/primitives/site-nav-control';
import type { NavItem } from '@/lib/navigation';

/**
 * Connects the `site-nav` primitive to the App Router: prefetches every
 * static destination once mounted, pushes validated routes, and opens
 * external links in a new tab.
 */
export function SiteNavBridge({ items }: { items: readonly NavItem[] }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    for (const item of items) {
      router.prefetch(item.href);
    }
  }, [items, router]);

  return (
    <SiteNavControl
      href={pathname}
      items={items}
      onNavigate={(href) => router.push(href)}
      onOpenExternal={(url) => window.open(url, '_blank', 'noopener')}
    />
  );
}
