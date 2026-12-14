import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, '..', 'src', 'app', 'layout.tsx'), 'utf8');

describe('root layout', () => {
  it('renders no header chrome', () => {
    expect(source).not.toContain('<header');
    expect(source).not.toContain('next/link');
    expect(source).not.toContain('ThemeToggle');
    expect(source).not.toContain('Dieu huong chinh');
  });

  it('mounts the agent bridges and console', () => {
    expect(source).toContain('<SiteNavBridge');
    expect(source).toContain('<ThemeBridge');
    expect(source).toContain('<AgentConsole');
  });

  it('leaves room for the floating agent launcher', () => {
    expect(source).toMatch(/<Container[^>]*pb-24/);
  });
});
