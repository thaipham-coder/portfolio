import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

describe('package constraints', () => {
  it('không phụ thuộc @ui-sdk ở bất kỳ field nào', () => {
    const fields = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
    for (const field of fields) {
      for (const name of Object.keys(pkg[field] ?? {})) {
        expect(name.startsWith('@ui-sdk/')).toBe(false);
      }
    }
  });

  it('export đủ subpath cho monorepo', () => {
    expect(pkg.exports).toMatchObject({
      '.': { types: './dist/src/index.d.ts', import: './dist/src/index.js' },
      './globals.css': './src/styles/globals.css',
      './components/*': './src/components/*.tsx',
      './lib/*': './src/lib/*.ts',
      './hooks/*': './src/hooks/*.ts',
    });
  });
});
