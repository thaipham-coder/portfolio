'use client';

import { definePrimitive } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';
import { isSectionId, parseDetailKey, type SectionEntry } from '@/lib/sections';
import { SITE_NAV_REF, externalUrl } from '@/lib/navigation';

interface SiteNavOptions {
  activeSection?: string;
  sections?: readonly SectionEntry[];
  meetingUrl?: string | null;
  onNavigate?: (section: string, detail?: string) => void;
  onOpenExternal?: (url: string) => void;
  /** Whether a parsed detail key names content the page actually has. */
  detailExists?: (detail: string) => boolean;
}

/**
 * The navigation surface of the agent bridge: sections and external links
 * as data, driven only by the `navigate` and `openExternal` actions. The root
 * is a screen-reader-only landmark; nothing in it is operable by pointer.
 */
const siteNavPrimitive = definePrimitive({
  name: 'site-nav',
  label: SITE_NAV_REF,
  options: {
    activeSection: 'string',
    sections: 'value',
    meetingUrl: 'value',
    onNavigate: 'callback',
    onOpenExternal: 'callback',
    detailExists: 'callback',
  },
  state: (options: SiteNavOptions) => ({
    activeSection: options.activeSection ?? '',
    sections: options.sections ?? [],
    meetingUrl: options.meetingUrl ?? null,
  }),
  sync: (options: SiteNavOptions) => ({
    ...(options.activeSection === undefined ? {} : { activeSection: options.activeSection }),
    ...(options.sections === undefined ? {} : { sections: options.sections }),
    ...(options.meetingUrl === undefined ? {} : { meetingUrl: options.meetingUrl }),
  }),
  api: (context) => ({
    navigate: (section: string, detail?: string) => {
      if (!isSectionId(section)) {
        throw new Error(`Invalid section: ${section}`);
      }
      if (detail !== undefined) {
        const parsed = parseDetailKey(detail);
        if (parsed === null) {
          throw new Error(`Invalid detail key: ${detail}`);
        }
        const detailExists = context.options().detailExists;
        if (detailExists !== undefined && !detailExists(parsed)) {
          throw new Error(`Unknown detail: ${detail}`);
        }
      }
      context.options().onNavigate?.(section, detail);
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
  sections: readonly SectionEntry[];
  activeSection?: string;
  /** Meeting link of the last booking; `/open meeting` opens it when set. */
  meetingUrl?: string | null;
  onNavigate: (section: string, detail?: string) => void;
  onOpenExternal: (url: string) => void;
  /** Whether a parsed detail key names content the page actually has. */
  detailExists?: (detail: string) => boolean;
}

/**
 * Wraps the site's section catalog so the agent bridge can navigate it.
 * The root holds text only: no link and no button is reachable by mouse.
 */
export function SiteNavControl({
  sections,
  activeSection,
  meetingUrl,
  onNavigate,
  onOpenExternal,
  detailExists,
}: SiteNavControlProps) {
  return (
    <parts.Root
      className="sr-only"
      aria-label={SITE_NAV_REF}
      data-agent-ref={SITE_NAV_REF}
      activeSection={activeSection}
      sections={sections}
      meetingUrl={meetingUrl}
      onNavigate={onNavigate}
      onOpenExternal={onOpenExternal}
      detailExists={detailExists}
    >
      <span>{sections.map((section) => section.label).join(', ')}</span>
    </parts.Root>
  );
}
