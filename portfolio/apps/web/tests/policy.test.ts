import { describe, expect, it } from 'vitest';
import { classify, webmcpAllow } from '@/agent/policy';

describe('classify', () => {
  it.each([
    [{ action: 'expect' }, 'allow'],
    [{ component: 'theme', action: 'setValue' }, 'allow'],
    [{ component: 'project-filter', action: 'clear' }, 'allow'],
    [{ component: 'project-filter', action: 'setValue' }, 'allow'],
    [{ component: 'booking', action: 'setTime' }, 'allow'],
    [{ component: 'booking', action: 'open' }, 'allow'],
    [{ component: 'booking', action: 'close' }, 'allow'],
    [{ component: 'booking', action: 'setDate' }, 'allow'],
    [{ component: 'booking', action: 'setName' }, 'allow'],
    [{ component: 'booking', action: 'setEmail' }, 'allow'],
    [{ component: 'booking', action: 'setNotes' }, 'allow'],
    [{ component: 'booking', action: 'reset' }, 'allow'],
    [{ component: 'booking-submit', action: 'submit' }, 'confirm'],
    [{ component: 'site-nav', action: 'navigate' }, 'deny'],
    [{ component: 'site-nav', action: 'openExternal' }, 'deny'],
    [{ component: 'site-nav', action: 'press' }, 'deny'],
    [{ component: 'theme', action: 'setValue', confirm: 'Chắc chưa?' }, 'confirm'],
    [{ component: 'theme', action: 'setValue', confirm: '' }, 'confirm'],
    [{ component: 'booking', action: 'submit' }, 'deny'],
    [{ component: 'booking', action: 'submit', confirm: 'Xác nhận' }, 'confirm'],
    [{ action: 'expect', confirm: 'Chắc chưa?' }, 'allow'],
    [{ component: 'unknown', action: 'press' }, 'deny'],
  ] as const)('%j → %s', (step, expected) => {
    expect(classify(step)).toBe(expected);
  });
});

describe('webmcpAllow', () => {
  it('từ chối bước cần confirm, cho phép bước allow', () => {
    expect(webmcpAllow({ component: 'theme', action: 'setValue' })).toBe(true);
    expect(webmcpAllow({ component: 'site-nav', action: 'openExternal' })).toBe(false);
    expect(webmcpAllow({ component: 'booking-submit', action: 'submit' })).toBe(false);
    expect(webmcpAllow({ component: 'booking-submit', action: 'submit', confirm: 'Xác nhận' })).toBe(false);
  });
});
