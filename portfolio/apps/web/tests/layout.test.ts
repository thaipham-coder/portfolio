import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, '..', 'src', 'app', 'layout.tsx'), 'utf8');

describe('root layout', () => {
  it('mounts the providers and bridges', () => {
    expect(source).toContain('<ThemeProvider');
    expect(source).toContain('<ConfirmProvider');
    expect(source).toContain('<ThemeBridge');
    expect(source).toContain('<WebMcpRegistrar');
  });

  it('exports the site metadata', () => {
    expect(source).toContain('export const metadata');
    expect(source).toContain('Phạm Hồng Thái');
  });
});
