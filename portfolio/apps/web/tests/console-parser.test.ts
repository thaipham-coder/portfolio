import { describe, expect, it } from 'vitest';
import { parseConsoleCommand } from '@/agent/console-parser';

describe('parseConsoleCommand', () => {
  it.each([
    ['/help', { kind: 'help' }],
    ['/clear', { kind: 'clear' }],
  ])('%s', (input, expected) => {
    expect(parseConsoleCommand(input)).toMatchObject(expected);
  });

  it('only accepts /help and /clear', () => {
    expect(parseConsoleCommand('/go blog').kind).toBe('error');
    expect(parseConsoleCommand('/act theme dark').kind).toBe('error');
    expect(parseConsoleCommand('/snapshot').kind).toBe('error');
    expect(parseConsoleCommand('/open github').kind).toBe('error');
    expect(parseConsoleCommand('/help').kind).toBe('help');
    expect(parseConsoleCommand('/clear').kind).toBe('clear');
  });

  it('lệnh sai trả error, không throw', () => {
    expect(parseConsoleCommand('hello').kind).toBe('error');
    expect(parseConsoleCommand('').kind).toBe('error');
    expect(parseConsoleCommand('/help now').kind).toBe('error');
    expect(parseConsoleCommand('/clear now').kind).toBe('error');
    expect(() => parseConsoleCommand('/act book')).not.toThrow();
  });
});
