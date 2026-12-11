import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { resolveTargetDir, runDemo } from '../bin/demo';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'scheduling-demo-'));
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
  it('scaffolds demo.ts, package.json and README.md into the target directory', () => {
    const targetDir = makeTempDir();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    runDemo(targetDir);

    expect(existsSync(join(targetDir, 'demo.ts'))).toBe(true);
    expect(existsSync(join(targetDir, 'package.json'))).toBe(true);
    expect(existsSync(join(targetDir, 'README.md'))).toBe(true);

    const demo = readFileSync(join(targetDir, 'demo.ts'), 'utf8');
    expect(demo).toContain('generateSlots');
    expect(demo).toContain('toIcs');

    const manifest = JSON.parse(readFileSync(join(targetDir, 'package.json'), 'utf8'));
    expect(manifest.dependencies['@thaipham-coder/scheduling']).toBeTruthy();
    expect(manifest.scripts.demo).toBeTruthy();

    const readme = readFileSync(join(targetDir, 'README.md'), 'utf8');
    expect(readme).toContain('pnpm dlx @thaipham-coder/scheduling demo');

    const output = log.mock.calls.flat().join('\n');
    expect(output).toContain('pnpm install && pnpm demo');
  });

  it('creates the target directory when it does not exist yet', () => {
    const targetDir = join(makeTempDir(), 'nested', 'demo');
    vi.spyOn(console, 'log').mockImplementation(() => {});

    runDemo(targetDir);

    expect(existsSync(join(targetDir, 'demo.ts'))).toBe(true);
  });
});

describe('resolveTargetDir', () => {
  const cwd = join('some', 'working', 'dir');

  it('defaults to cwd when no arguments are given', () => {
    expect(resolveTargetDir([], cwd)).toBe(cwd);
  });

  it('treats a leading demo token as a subcommand, not a directory', () => {
    expect(resolveTargetDir(['demo'], cwd)).toBe(cwd);
    expect(resolveTargetDir(['demo', 'somewhere'], cwd)).toBe('somewhere');
  });

  it('honors an explicit directory without the demo token', () => {
    expect(resolveTargetDir(['somewhere'], cwd)).toBe('somewhere');
  });
});
