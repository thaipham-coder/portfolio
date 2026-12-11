import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { runInit } from '../bin/init';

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
