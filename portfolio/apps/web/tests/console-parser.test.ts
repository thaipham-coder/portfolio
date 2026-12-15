import { describe, expect, it } from 'vitest';
import { parseConsoleCommand } from '@/agent/console-parser';

describe('parseConsoleCommand', () => {
  it.each([
    ['/snapshot', { kind: 'snapshot' }],
    ['/help', { kind: 'help' }],
    ['/clear', { kind: 'clear' }],
    ['/query SEO', { kind: 'query', text: 'SEO' }],
    [
      '/act theme dark',
      { kind: 'act', steps: [{ ref: 'Giao diện', action: 'setValue', args: ['dark'] }] },
    ],
    [
      '/act theme system',
      { kind: 'act', steps: [{ ref: 'Giao diện', action: 'setValue', args: ['system'] }] },
    ],
    [
      '/act filter all',
      { kind: 'act', steps: [{ ref: 'Lọc dự án', action: 'setValue', args: ['all'] }] },
    ],
    [
      '/act book date 2026-12-15',
      { kind: 'act', steps: [{ ref: 'Đặt lịch', action: 'setDate', args: ['2026-12-15'] }] },
    ],
    [
      '/act book time 19:00',
      { kind: 'act', steps: [{ ref: 'Đặt lịch', action: 'setTime', args: ['19:00'] }] },
    ],
    ['/act book open', { kind: 'act', steps: [{ ref: 'Đặt lịch', action: 'open' }] }],
    ['/act book close', { kind: 'act', steps: [{ ref: 'Đặt lịch', action: 'close' }] }],
    ['/act book reset', { kind: 'act', steps: [{ ref: 'Đặt lịch', action: 'reset' }] }],
    ['/act book submit', { kind: 'act', steps: [{ ref: 'booking-submit', action: 'submit' }] }],
    [
      '/go blog',
      { kind: 'act', steps: [{ ref: 'Dieu huong trang', action: 'navigate', args: ['blog'] }] },
    ],
    [
      '/go kinh-nghiem',
      {
        kind: 'act',
        steps: [{ ref: 'Dieu huong trang', action: 'navigate', args: ['experience'] }],
      },
    ],
    [
      '/go home',
      { kind: 'act', steps: [{ ref: 'Dieu huong trang', action: 'navigate', args: ['about'] }] },
    ],
    [
      '/go post hello-world',
      {
        kind: 'act',
        steps: [{ ref: 'Dieu huong trang', action: 'navigate', args: ['blog', 'post:hello-world'] }],
      },
    ],
    [
      '/go project my-app',
      {
        kind: 'act',
        steps: [{ ref: 'Dieu huong trang', action: 'navigate', args: ['projects', 'project:my-app'] }],
      },
    ],
    [
      '/open github',
      { kind: 'act', steps: [{ ref: 'Dieu huong trang', action: 'openExternal', args: ['github'] }] },
    ],
    [
      '/open meeting',
      { kind: 'act', steps: [{ ref: 'Dieu huong trang', action: 'openExternal', args: ['meeting'] }] },
    ],
  ])('%s', (input, expected) => {
    expect(parseConsoleCommand(input)).toMatchObject(expected);
  });

  it.each([
    ['/act book name Nguyễn Văn A', 'setName', 'Nguyễn Văn A'],
    ['/act book email a@example.com', 'setEmail', 'a@example.com'],
    ['/act book notes Ghi chú có khoảng trắng', 'setNotes', 'Ghi chú có khoảng trắng'],
  ])('%s giữ nguyên phần text còn lại của dòng', (input, action, text) => {
    expect(parseConsoleCommand(input)).toEqual({
      kind: 'act',
      steps: [{ ref: 'Đặt lịch', action, args: [text] }],
    });
  });

  it('lệnh sai trả error, không throw', () => {
    expect(parseConsoleCommand('/act theme xanh').kind).toBe('error');
    expect(parseConsoleCommand('hello').kind).toBe('error');
    expect(parseConsoleCommand('').kind).toBe('error');
    expect(parseConsoleCommand('/act').kind).toBe('error');
    expect(parseConsoleCommand('/act book date 15-12-2026').kind).toBe('error');
    expect(parseConsoleCommand('/act book time 7pm').kind).toBe('error');
    expect(parseConsoleCommand('/act book open now').kind).toBe('error');
    expect(parseConsoleCommand('/act book reset now').kind).toBe('error');
    expect(parseConsoleCommand('/go').kind).toBe('error');
    expect(parseConsoleCommand('/go unknown').kind).toBe('error');
    expect(parseConsoleCommand('/go post').kind).toBe('error');
    expect(parseConsoleCommand('/go post ../etc').kind).toBe('error');
    expect(parseConsoleCommand('/go blog extra').kind).toBe('error');
    expect(parseConsoleCommand('/open evil').kind).toBe('error');
    expect(parseConsoleCommand('/open constructor').kind).toBe('error');
    expect(() => parseConsoleCommand('/act book')).not.toThrow();
  });
});
