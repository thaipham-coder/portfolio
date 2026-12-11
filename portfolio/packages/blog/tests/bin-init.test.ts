import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { isDirectRun, resolveTargetDir, runInit } from '../bin/init';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'blog-init-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('runInit', () => {
  it('scaffolds the env example and content directory', () => {
    const targetDir = makeTempDir();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    runInit(targetDir);

    expect(existsSync(join(targetDir, 'notion-sync.example.env'))).toBe(true);
    expect(existsSync(join(targetDir, 'content', '.gitkeep'))).toBe(true);

    const envExample = readFileSync(join(targetDir, 'notion-sync.example.env'), 'utf8');
    expect(envExample).toContain('NOTION_TOKEN=');
    expect(envExample).toContain('NOTION_DATABASE_ID=');

    const output = log.mock.calls.flat().join('\n');
    expect(output.match(/^\s+\d\. /gm)).toHaveLength(3);
  });
});

describe('resolveTargetDir', () => {
  const cwd = join('some', 'working', 'dir');

  it('defaults to cwd when no arguments are given', () => {
    expect(resolveTargetDir([], cwd)).toBe(cwd);
  });

  it('treats a leading init token as a subcommand, not a directory', () => {
    expect(resolveTargetDir(['init'], cwd)).toBe(cwd);
    expect(resolveTargetDir(['init', 'somewhere'], cwd)).toBe('somewhere');
  });

  it('honors an explicit directory without the init token', () => {
    expect(resolveTargetDir(['somewhere'], cwd)).toBe('somewhere');
  });
});

describe('isDirectRun', () => {
  const binDir = fileURLToPath(new URL('../bin', import.meta.url));
  const moduleUrl = pathToFileURL(join(binDir, 'init.ts')).href;

  it('is false without an entry path or for a different module', () => {
    expect(isDirectRun(undefined, moduleUrl)).toBe(false);
    expect(isDirectRun(join(binDir, 'not-the-entry.ts'), moduleUrl)).toBe(false);
  });

  it('matches through a shim-like link to the same module', () => {
    const linkDir = join(makeTempDir(), 'bin-shim');
    try {
      symlinkSync(binDir, linkDir, 'junction');
    } catch {
      return; // linking is not permitted for this user/platform
    }

    try {
      expect(isDirectRun(join(linkDir, 'init.ts'), moduleUrl)).toBe(true);
    } finally {
      rmSync(linkDir, { recursive: false, force: true });
    }
  });
});

describe('bin entry', () => {
  const binPath = fileURLToPath(new URL('../bin/init.ts', import.meta.url));

  it('scaffolds into the directory after the init subcommand', () => {
    const cwd = makeTempDir();
    const targetDir = makeTempDir();

    const result = spawnSync(process.execPath, [binPath, 'init', targetDir], {
      cwd,
      encoding: 'utf8',
    });

    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(targetDir, 'notion-sync.example.env'))).toBe(true);
    expect(existsSync(join(targetDir, 'content', '.gitkeep'))).toBe(true);
    expect(existsSync(join(cwd, 'init'))).toBe(false);
  });

  it('scaffolds into cwd when only the init subcommand is passed', () => {
    const cwd = makeTempDir();

    const result = spawnSync(process.execPath, [binPath, 'init'], {
      cwd,
      encoding: 'utf8',
    });

    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(cwd, 'notion-sync.example.env'))).toBe(true);
    expect(existsSync(join(cwd, 'content', '.gitkeep'))).toBe(true);
    expect(existsSync(join(cwd, 'init'))).toBe(false);
  });
});
