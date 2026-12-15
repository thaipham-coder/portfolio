import { cleanup, render } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteNavBridge } from '@/components/site-nav-bridge';
import { SECTIONS } from '@/lib/sections';
import { setMeetingUrl } from '@/lib/meeting-url';
import { NOTION_PUBLIC_URL, SITE_NAV_REF } from '@/lib/navigation';

afterEach(() => {
  cleanup();
  setMeetingUrl(null);
  vi.restoreAllMocks();
});

describe('SiteNavBridge', () => {
  it('navigates to a section instead of pushing a route', async () => {
    const onNavigate = vi.fn();
    const agent = createAgent();
    render(<SiteNavBridge sections={SECTIONS} activeSection="about" onNavigate={onNavigate} />);

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['book'] }],
    });

    expect(result.ok).toBe(true);
    expect(onNavigate).toHaveBeenCalledWith('book', undefined);
  });

  it('opens an external link in a new tab', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const agent = createAgent();
    render(<SiteNavBridge sections={SECTIONS} activeSection="about" onNavigate={vi.fn()} />);

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'openExternal', args: ['notion'] }],
    });

    expect(result.ok).toBe(true);
    expect(open).toHaveBeenCalledWith(NOTION_PUBLIC_URL, '_blank', 'noopener,noreferrer');
  });

  it('opens the booked meeting link in a new tab', async () => {
    const meetingUrl = 'https://meet.example/x';
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const agent = createAgent();
    setMeetingUrl(meetingUrl);
    render(<SiteNavBridge sections={SECTIONS} activeSection="about" onNavigate={vi.fn()} />);

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'openExternal', args: ['meeting'] }],
    });

    expect(result.ok).toBe(true);
    expect(open).toHaveBeenCalledWith(meetingUrl, '_blank', 'noopener,noreferrer');
  });

  it('fails cleanly when a step runs before the bridge mounts', async () => {
    const agent = createAgent();

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['blog'] }],
    });

    expect(result.ok).toBe(false);
  });
});
