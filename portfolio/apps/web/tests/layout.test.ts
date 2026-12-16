import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(__dirname, '..', 'src', 'app', 'layout.tsx'), 'utf8');

describe('root layout', () => {
  it('mounts the theme provider without the removed bridges', () => {
    expect(source).toContain('<ThemeProvider');
    expect(source).not.toContain('<ConfirmProvider');
    expect(source).not.toContain('<ThemeBridge');
    expect(source).not.toContain('<WebMcpRegistrar');
  });

  it('exports the site metadata', () => {
    expect(source).toContain('export const metadata');
    expect(source).toContain('Phạm Hồng Thái');
  });
});
