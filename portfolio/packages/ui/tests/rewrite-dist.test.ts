import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { rewriteDistImports } from '../../../scripts/rewrite-dist-imports.mjs';

const dirs: string[] = [];
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });

describe('rewriteDistImports', () => {
  it('đổi self-reference thành import tương đối .js', () => {
    const dist = mkdtempSync(join(tmpdir(), 'ui-dist-'));
    dirs.push(dist);
    mkdirSync(join(dist, 'src', 'lib'), { recursive: true });
    writeFileSync(join(dist, 'src', 'index.js'), "export { cn } from '@thaipham-coder/ui/lib/utils';\nexport { Button } from '@thaipham-coder/ui/components/Button';\n");
    const count = rewriteDistImports(dist);
    expect(count).toBe(1);
    const output = readFileSync(join(dist, 'src', 'index.js'), 'utf8');
    expect(output).toContain("from './lib/utils.js'");
    expect(output).toContain("from './components/Button.js'");
  });
});
