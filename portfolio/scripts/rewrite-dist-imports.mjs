import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Matches self-references such as `@thaipham-coder/ui/lib/utils` or `@thaipham-coder/ui/components/Button`. */
const SELF_REFERENCE = /@thaipham-coder\/ui\/([A-Za-z0-9-]+\/[A-Za-z0-9/-]+)/g;

function collectEmittedFiles(dir) {
  const files = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectEmittedFiles(entryPath));
    } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.d.ts'))) {
      files.push(entryPath);
    }
  }

  return files;
}

function toPosixPath(filePath) {
  return filePath.split(sep).join('/');
}

/**
 * Rewrites `@thaipham-coder/ui/<subpath>` self-references in emitted `dist`
 * files to relative `.js` imports, e.g. `./lib/utils.js`.
 *
 * @param {string} distDir the `dist` directory produced by `tsc`
 * @returns {number} how many files were rewritten
 */
export function rewriteDistImports(distDir) {
  let rewritten = 0;

  for (const file of collectEmittedFiles(distDir)) {
    const source = readFileSync(file, 'utf8');
    const output = source.replace(SELF_REFERENCE, (_match, subpath) => {
      const target = join(distDir, 'src', `${subpath}.js`);
      const relativePath = toPosixPath(relative(dirname(file), target));
      return relativePath.startsWith('.') ? relativePath : `./${relativePath}`;
    });

    if (output !== source) {
      writeFileSync(file, output);
      rewritten += 1;
    }
  }

  return rewritten;
}

const invokedScript = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';

if (invokedScript === import.meta.url) {
  // `distDir` arguments are monorepo-root relative (`packages/ui/dist`), even
  // when pnpm runs the build from inside `packages/ui`.
  const monorepoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  rewriteDistImports(resolve(monorepoRoot, process.argv[2] ?? 'packages/ui/dist'));
}
