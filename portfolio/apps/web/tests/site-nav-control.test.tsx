import { cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteNavControl } from '@/agent/primitives/site-nav-control';
import { SECTIONS } from '@/lib/sections';
import { REPO_URL, SITE_NAV_REF } from '@/lib/navigation';

afterEach(cleanup);

function renderControl(
  meetingUrl?: string | null,
  detailExists?: (detail: string) => boolean,
) {
  const onNavigate = vi.fn();
  const onOpenExternal = vi.fn();
  render(
    <SiteNavControl
      sections={SECTIONS}
      activeSection="about"
      meetingUrl={meetingUrl}
      onNavigate={onNavigate}
      onOpenExternal={onOpenExternal}
      detailExists={detailExists}
    />,
  );
  return { onNavigate, onOpenExternal };
}

describe('SiteNavControl', () => {
  it('registers a named navigation surface with navigate and openExternal actions', () => {
    const agent = createAgent();
    renderControl();

    const surface = agent
      .snapshot()
      .find((component) => component.ref === SITE_NAV_REF || component.label === SITE_NAV_REF);

    expect(surface?.actions).toEqual(expect.arrayContaining(['navigate', 'openExternal']));
  });

  it('navigates to a valid section through the agent', async () => {
    const agent = createAgent();
    const { onNavigate } = renderControl();

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['blog'] }],
    });

    expect(result.ok).toBe(true);
    expect(onNavigate).toHaveBeenCalledWith('blog', undefined);
  });

  it('navigates to a section detail through the agent', async () => {
    const agent = createAgent();
    const { onNavigate } = renderControl();

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['blog', 'post:hello-world'] }],
    });

    expect(result.ok).toBe(true);
    expect(onNavigate).toHaveBeenCalledWith('blog', 'post:hello-world');
  });

  it('refuses a detail that detailExists rejects', async () => {
    const agent = createAgent();
    const { onNavigate } = renderControl(undefined, () => false);

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['blog', 'post:deleted-post'] }],
    });

    expect(result.ok).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('refuses to navigate to an invalid section', async () => {
    const agent = createAgent();
    const { onNavigate } = renderControl();

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['https://evil.com'] }],
    });

    expect(result.ok).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('refuses an invalid detail key', async () => {
    const agent = createAgent();
    const { onNavigate } = renderControl();

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'navigate', args: ['blog', 'post:../etc'] }],
    });

    expect(result.ok).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('opens a known external link through the agent', async () => {
    const agent = createAgent();
    const { onOpenExternal } = renderControl();

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'openExternal', args: ['github'] }],
    });

    expect(result.ok).toBe(true);
    expect(onOpenExternal).toHaveBeenCalledWith(REPO_URL);
  });

  it('refuses an unknown external link', async () => {
    const agent = createAgent();
    const { onOpenExternal } = renderControl();

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'openExternal', args: ['evil'] }],
    });

    expect(result.ok).toBe(false);
    expect(onOpenExternal).not.toHaveBeenCalled();
  });

  it('opens the booked meeting link through the agent', async () => {
    const agent = createAgent();
    const meetingUrl = 'https://meet.example/x';
    const { onOpenExternal } = renderControl(meetingUrl);

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'openExternal', args: ['meeting'] }],
    });

    expect(result.ok).toBe(true);
    expect(onOpenExternal).toHaveBeenCalledWith(meetingUrl);
  });

  it('refuses the meeting link before a booking exists', async () => {
    const agent = createAgent();
    const { onOpenExternal } = renderControl(null);

    const result = await agent.act({
      steps: [{ ref: SITE_NAV_REF, action: 'openExternal', args: ['meeting'] }],
    });

    expect(result.ok).toBe(false);
    expect(onOpenExternal).not.toHaveBeenCalled();
  });

  it('renders no mouse-operable controls', () => {
    renderControl();

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
