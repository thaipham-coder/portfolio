'use client';

import { useSyncExternalStore } from 'react';
import { SiteNavControl } from '@/agent/primitives/site-nav-control';
import { getMeetingUrl, subscribeMeetingUrl } from '@/lib/meeting-url';
import type { SectionEntry } from '@/lib/sections';

const getServerMeetingUrl = () => null;

export interface SiteNavBridgeProps {
  sections: readonly SectionEntry[];
  activeSection: string;
  onNavigate: (section: string, detail?: string) => void;
}

/**
 * Connects the `site-nav` primitive to the shell: forwards section navigation,
 * opens external links in a new tab, and exposes the booked meeting link.
 */
export function SiteNavBridge({ sections, activeSection, onNavigate }: SiteNavBridgeProps) {
  const meetingUrl = useSyncExternalStore(
    subscribeMeetingUrl,
    getMeetingUrl,
    getServerMeetingUrl,
  );

  return (
    <SiteNavControl
      sections={sections}
      activeSection={activeSection}
      meetingUrl={meetingUrl}
      onNavigate={onNavigate}
      onOpenExternal={(url) => window.open(url, '_blank', 'noopener,noreferrer')}
    />
  );
}
