import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, '..', 'src', 'app', 'layout.tsx'), 'utf8');

describe('root layout', () => {
  it('mounts the shell and bridges', () => {
    expect(source).toContain('<AppShell');
    expect(source).toContain('<SiteNavBridge');
    expect(source).toContain('<ThemeBridge');
    expect(source).toContain('<WebMcpRegistrar');
  });
});
