import { describe, expect, it } from 'vitest';
import { classify, webmcpAllow } from '@/agent/policy';

describe('classify', () => {
  it.each([
    [{ action: 'expect' }, 'allow'],
    [{ component: 'theme', action: 'setValue' }, 'allow'],
    [{ component: 'project-filter', action: 'clear' }, 'allow'],
    [{ component: 'booking', action: 'setTime' }, 'allow'],
    [{ component: 'booking-submit', action: 'submit' }, 'confirm'],
    [{ component: 'theme', action: 'setValue', confirm: 'Chắc chưa?' }, 'confirm'],
    [{ component: 'booking', action: 'submit' }, 'deny'],
    [{ component: 'unknown', action: 'press' }, 'deny'],
  ] as const)('%j → %s', (step, expected) => {
    expect(classify(step)).toBe(expected);
  });
});

describe('webmcpAllow', () => {
  it('từ chối bước cần confirm, cho phép bước allow', () => {
    expect(webmcpAllow({ component: 'theme', action: 'setValue' })).toBe(true);
    expect(webmcpAllow({ component: 'booking-submit', action: 'submit' })).toBe(false);
    expect(webmcpAllow({ component: 'booking-submit', action: 'submit', confirm: 'Xác nhận' })).toBe(false);
  });
});
