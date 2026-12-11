import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { applyPackageNames } from './apply-package-names.mjs';

function writeJson(filePath, value) {
  writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

test('applyPackageNames writes names from config and rewrites web specifiers', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'apply-package-names-'));

  try {
    for (const pkg of ['ui', 'blog', 'scheduling']) {
      mkdirSync(join(tmp, 'packages', pkg), { recursive: true });
      writeJson(join(tmp, 'packages', pkg, 'package.json'), {
        name: pkg,
        version: '0.0.0',
      });
    }

    mkdirSync(join(tmp, 'apps', 'web'), { recursive: true });
    writeJson(join(tmp, 'apps', 'web', 'package.json'), {
      name: 'web',
      dependencies: {
        '@thaipham-coder/ui': 'workspace:*',
      },
    });

    mkdirSync(join(tmp, 'config'), { recursive: true });
    writeJson(join(tmp, 'config', 'packages.json'), {
      scope: '@testscope',
      names: { ui: 'ui', blog: 'blog', scheduling: 'scheduling' },
    });

    applyPackageNames(tmp);

    assert.equal(readJson(join(tmp, 'packages', 'ui', 'package.json')).name, '@testscope/ui');
    assert.equal(readJson(join(tmp, 'packages', 'blog', 'package.json')).name, '@testscope/blog');
    assert.equal(
      readJson(join(tmp, 'packages', 'scheduling', 'package.json')).name,
      '@testscope/scheduling',
    );
    assert.equal(
      readJson(join(tmp, 'apps', 'web', 'package.json')).dependencies['@testscope/ui'],
      'workspace:*',
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
