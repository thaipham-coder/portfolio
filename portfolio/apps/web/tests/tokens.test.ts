import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN = /(?:^|\s)(?:text|bg|border|ring|outline|fill|stroke)-(?:slate|emerald|red|green|gray|zinc|neutral)-\d{2,3}\b|(?:^|\s)bg-white\b/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.(tsx|ts)$/.test(entry) && !entry.endsWith('.test.ts') && !entry.endsWith('.test.tsx') ? [path] : [];
  });
}

/** Tokens declared in a top-level CSS block, e.g. `:root` or `.dark`. */
function block(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start));
}

function token(blockText: string, name: string): string {
  const match = blockText.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`));
  if (!match) throw new Error(`thiếu token ${name}`);
  return match[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('design tokens', () => {
  it('không còn class màu hardcode trong src', () => {
    const offenders = walk(join(__dirname, '..', 'src')).flatMap((file) =>
      readFileSync(file, 'utf8').split('\n').flatMap((line, i) => (FORBIDDEN.test(line) ? [`${file}:${i + 1}: ${line.trim()}`] : [])),
    );
    expect(offenders).toEqual([]);
  });

  it('dùng palette monochrome tạm thời', () => {
    const css = readFileSync(join(__dirname, '..', '..', '..', 'packages', 'ui', 'src', 'styles', 'globals.css'), 'utf8');
    expect(css).toContain('--background: #fafafa');
    expect(css).toContain('--foreground: #0a0a0a');
    expect(css).toContain('--surface: #ffffff');
    expect(css).toContain('--background: #09090b');
    expect(css).toContain('--surface: #111113');
    expect(css).toContain('@custom-variant dark (&:where(.dark, .dark *));');
    // The sidebar frame follows the page background in both themes: check each
    // block so a regression in one theme can't hide behind the other.
    for (const selector of [':root', '.dark']) {
      expect(block(css, selector)).toContain('--sidebar: var(--background);');
    }
  });

  it('--subtle đạt WCAG AA 4.5:1 cho nhãn text-xs ở cả hai theme', () => {
    const css = readFileSync(join(__dirname, '..', '..', '..', 'packages', 'ui', 'src', 'styles', 'globals.css'), 'utf8');
    for (const selector of [':root', '.dark']) {
      const tokens = block(css, selector);
      expect(contrast(token(tokens, '--subtle'), token(tokens, '--background'))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('has no agent highlight selector', () => {
    const css = readFileSync(join(__dirname, '..', 'src', 'app', 'globals.css'), 'utf8');
    expect(css).not.toContain('[data-agent-active]');
  });

  it('has no @ui-sdk dependencies', () => {
    const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));
    expect(pkg.dependencies?.['@ui-sdk/core']).toBeUndefined();
    expect(pkg.dependencies?.['@ui-sdk/react']).toBeUndefined();
  });
});
