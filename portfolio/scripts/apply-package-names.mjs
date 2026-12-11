import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Scope used before names are applied; config/packages.json is the source of truth. */
const DEFAULT_SCOPE = '@thaipham-coder';

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, value) {
  writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * Applies package names from config/packages.json:
 * - sets `name` to `@<scope>/<name>` for the ui, blog and scheduling packages
 * - rewrites `@thaipham-coder/*` specifiers in apps/web/package.json to `@<scope>/*`
 *
 * @param {string} rootDir monorepo root (the directory containing config/)
 */
export function applyPackageNames(rootDir) {
  const { scope, names } = readJson(join(rootDir, 'config', 'packages.json'));

  if (typeof scope !== 'string' || !scope.startsWith('@')) {
    throw new Error(`Invalid scope in config/packages.json: ${String(scope)}`);
  }

  for (const [key, name] of Object.entries(names)) {
    const packageJsonPath = join(rootDir, 'packages', key, 'package.json');
    const packageJson = readJson(packageJsonPath);
    packageJson.name = `${scope}/${name}`;
    writeJson(packageJsonPath, packageJson);
  }

  const webPackageJsonPath = join(rootDir, 'apps', 'web', 'package.json');
  const webPackageJson = readJson(webPackageJsonPath);

  for (const field of DEPENDENCY_FIELDS) {
    const dependencies = webPackageJson[field];
    if (!dependencies) continue;

    for (const [specifier, version] of Object.entries(dependencies)) {
      if (!specifier.startsWith(`${DEFAULT_SCOPE}/`)) continue;
      delete dependencies[specifier];
      dependencies[`${scope}/${specifier.slice(DEFAULT_SCOPE.length + 1)}`] = version;
    }
  }

  writeJson(webPackageJsonPath, webPackageJson);
}

const invokedScript = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : '';

if (invokedScript === import.meta.url) {
  applyPackageNames(process.cwd());
}
