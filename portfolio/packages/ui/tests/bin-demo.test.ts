import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { runDemo } from '../bin/demo';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'ui-demo-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('runDemo', () => {
  it('scaffolds demo.tsx, package.json and README.md into the target directory', () => {
    const targetDir = makeTempDir();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    runDemo(targetDir);

    expect(existsSync(join(targetDir, 'demo.tsx'))).toBe(true);
    expect(existsSync(join(targetDir, 'package.json'))).toBe(true);
    expect(existsSync(join(targetDir, 'README.md'))).toBe(true);

    const demo = readFileSync(join(targetDir, 'demo.tsx'), 'utf8');
    expect(demo).toContain('ProjectCard');

    const manifest = JSON.parse(readFileSync(join(targetDir, 'package.json'), 'utf8'));
    expect(manifest.scripts.dev).toBeTruthy();
    expect(manifest.dependencies.motion).toBeTruthy();

    const readme = readFileSync(join(targetDir, 'README.md'), 'utf8');
    expect(readme).toContain('@thaipham-coder/ui');

    const output = log.mock.calls.flat().join('\n');
    expect(output).toContain('pnpm install && pnpm dev');
  });

  it('scaffolds a runnable Vite entry: index.html, main.tsx and vite.config.ts', () => {
    const targetDir = makeTempDir();
    vi.spyOn(console, 'log').mockImplementation(() => {});

    runDemo(targetDir);

    expect(existsSync(join(targetDir, 'index.html'))).toBe(true);
    expect(existsSync(join(targetDir, 'main.tsx'))).toBe(true);
    expect(existsSync(join(targetDir, 'vite.config.ts'))).toBe(true);

    const html = readFileSync(join(targetDir, 'index.html'), 'utf8');
    expect(html).toContain('id="root"');
    expect(html).toContain('src="/main.tsx"');

    const main = readFileSync(join(targetDir, 'main.tsx'), 'utf8');
    expect(main).toContain("from 'react'");
    expect(main).toContain("from 'react-dom/client'");
    expect(main).toContain("from './demo'");
    expect(main).toContain('createRoot');
    expect(main).toContain('<Demo />');

    const viteConfig = readFileSync(join(targetDir, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain("from '@vitejs/plugin-react'");
    expect(viteConfig).toContain('react()');
  });

  it('creates the target directory when it does not exist yet', () => {
    const targetDir = join(makeTempDir(), 'nested', 'demo');
    vi.spyOn(console, 'log').mockImplementation(() => {});

    runDemo(targetDir);

    expect(existsSync(join(targetDir, 'demo.tsx'))).toBe(true);
  });
});
