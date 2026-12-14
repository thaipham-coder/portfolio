export type SectionEntry = { id: string; label: string };

/**
 * Sections of each page that the sidebar's "On this page" list can scroll to.
 * A route without an entry simply hides the list.
 */
export const SECTIONS: Record<string, readonly SectionEntry[]> = {
  '/': [
    { id: 'about', label: 'Về tôi' },
    { id: 'projects', label: 'Dự án' },
  ],
};
