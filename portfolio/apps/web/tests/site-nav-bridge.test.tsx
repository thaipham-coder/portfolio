import { cleanup, render } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteNavBridge } from '@/components/site-nav-bridge';
import { setMeetingUrl } from '@/lib/meeting-url';
import { NAV_ITEMS, NOTION_PUBLIC_URL, SITE_NAV_REF } from '@/lib/navigation';

const router = vi.hoisted(() => ({ push: vi.fn(), prefetch: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/blog',
}));

afterEach(() => {
  cleanup();
  setMeetingUrl(null);
  router.push.mockClear();
  router.prefetch.mockClear();
  vi.restoreAllMocks();
});

describe('SiteNavBridge', () => {
  it('prefetches every static destination', () => {
    render(<SiteNavBridge items={NAV_ITEMS} />);

    expect(router.prefetch).toHaveBeenCalledTimes(NAV_ITEMS.length);
    for (const item of NAV_ITEMS) {
      expect(router.prefetch).toHaveBeenCalledWith(item.href);
    }
  });

  it('pushes a route the agent navigates to', async () => {
    const agent = createAgent();
    render(<SiteNavBridge items={NAV_ITEMS} />);

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['/blog'] }],
    });

    expect(result.ok).toBe(true);
    expect(router.push).toHaveBeenCalledWith('/blog');
  });

  it('opens an external link in a new tab', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const agent = createAgent();
    render(<SiteNavBridge items={NAV_ITEMS} />);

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
    render(<SiteNavBridge items={NAV_ITEMS} />);

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'openExternal', args: ['meeting'] }],
    });

    expect(result.ok).toBe(true);
    expect(open).toHaveBeenCalledWith(meetingUrl, '_blank', 'noopener,noreferrer');
  });

  it('fails cleanly when a step runs before the bridge mounts', async () => {
    const agent = createAgent();

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['/blog'] }],
    });

    expect(result.ok).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
  });
});
