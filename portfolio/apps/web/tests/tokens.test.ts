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

describe('design tokens', () => {
  it('không còn class màu hardcode trong src', () => {
    const offenders = walk(join(__dirname, '..', 'src')).flatMap((file) =>
      readFileSync(file, 'utf8').split('\n').flatMap((line, i) => (FORBIDDEN.test(line) ? [`${file}:${i + 1}: ${line.trim()}`] : [])),
    );
    expect(offenders).toEqual([]);
  });
});
