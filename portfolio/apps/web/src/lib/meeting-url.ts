/**
 * The meeting link of the last successful booking, shared between the form
 * that receives it and the navigation bridge that opens it.
 *
 * Module scope (like `agent/confirm.tsx`) so non-React code can read it
 * without a hook; `SiteNavBridge` subscribes through `useSyncExternalStore`.
 */
let meetingUrl: string | null = null;
const listeners = new Set<() => void>();

export function getMeetingUrl(): string | null {
  return meetingUrl;
}

export function setMeetingUrl(url: string | null): void {
  // Only an https link may ever be opened: the value can arrive from an API.
  if (url !== null && !url.startsWith('https:')) return;
  if (meetingUrl === url) return;

  meetingUrl = url;
  for (const listener of listeners) listener();
}

export function subscribeMeetingUrl(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
