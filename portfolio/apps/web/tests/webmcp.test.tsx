import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const { getAgent } = vi.hoisted(() => ({
  getAgent: vi.fn(() => ({ act: vi.fn(async () => ({ ok: true })) })),
}));

vi.mock('@/agent/agent', () => ({ getAgent }));

// Spy on registerTools while still running the real one, so registration goes
// through the mocked `document.modelContext` and the spy exposes the `allow`
// callback the component handed it.
vi.mock('@ui-sdk/react/agent', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@ui-sdk/react/agent')>();
  return { ...actual, registerTools: vi.fn(actual.registerTools) };
});

import { registerTools } from '@ui-sdk/react/agent';
import { WebMcpRegistrar } from '@/agent/register-webmcp';

interface RegisteredTool {
  name: string;
  execute: (input: unknown) => Promise<unknown>;
}

type RegisterTool = (
  tool: RegisteredTool,
  options?: { signal?: AbortSignal },
) => Promise<{ unregister: () => void }>;

function installModelContext() {
  const registerTool = vi.fn<RegisterTool>(async () => ({ unregister: vi.fn() }));
  Object.assign(document, { modelContext: { registerTool } });
  return registerTool;
}

afterEach(() => {
  cleanup();
  delete (document as Document & { modelContext?: unknown }).modelContext;
  vi.clearAllMocks();
});

it('không làm gì khi browser không có document.modelContext', () => {
  expect(() => render(<WebMcpRegistrar />)).not.toThrow();
  expect(vi.mocked(registerTools)).not.toHaveBeenCalled();
});

it('đăng ký 4 tool và abort signal khi unmount', () => {
  const registerTool = installModelContext();

  const { unmount } = render(<WebMcpRegistrar />);

  expect(registerTool).toHaveBeenCalledTimes(4);
  expect(registerTool.mock.calls.map(([tool]) => tool.name)).toEqual([
    'act',
    'query',
    'snapshot',
    'navigate_section',
  ]);

  const signals = registerTool.mock.calls.map(([, options]) => options?.signal);
  expect(signals).toHaveLength(4);
  for (const signal of signals) expect(signal?.aborted).toBe(false);

  unmount();

  // WebMCP unregisters a tool when the signal it was registered with aborts.
  for (const signal of signals) expect(signal?.aborted).toBe(true);
});

it('đăng ký navigate_section và đi qua policy allow', async () => {
  const registerTool = installModelContext();
  render(<WebMcpRegistrar />);

  const tool = registerTool.mock.calls
    .map(([registered]) => registered)
    .find((registered) => registered.name === 'navigate_section');
  expect(tool).toBeTruthy();
  if (!tool) throw new Error('navigate_section chưa được đăng ký');

  const ok = await tool.execute({ section: 'blog' });
  expect(ok).toMatchObject({ ok: true, section: 'blog' });

  const bad = await tool.execute({ section: 'javascript:alert(1)' });
  expect(bad).toMatchObject({ ok: false });
});

it('không đăng ký tool khi browser thiếu modelContext', () => {
  const registerTool = installModelContext();
  Object.assign(document, { modelContext: undefined });
  render(<WebMcpRegistrar />);
  expect(registerTool).not.toHaveBeenCalled();
});

it('allow từ chối bước cần confirm và cho phép bước an toàn', () => {
  installModelContext();
  render(<WebMcpRegistrar />);

  const allow = vi.mocked(registerTools).mock.calls[0]?.[1].allow;
  expect(allow).toBeTypeOf('function');

  const context = { signal: new AbortController().signal };
  expect(
    allow!({ ref: 'theme', component: 'theme', action: 'setValue', args: ['dark'] }, context),
  ).toBe(true);
  expect(
    allow!({ ref: 'nav', component: 'site-nav', action: 'navigate', args: ['/blog'] }, context),
  ).toBe(true);
  expect(
    allow!({ ref: 'book', component: 'booking-submit', action: 'submit', args: [] }, context),
  ).toBe(false);
  expect(
    allow!(
      {
        ref: 'book',
        component: 'booking-submit',
        action: 'submit',
        confirm: 'Xác nhận đặt lịch',
        args: [],
      },
      context,
    ),
  ).toBe(false);
});
