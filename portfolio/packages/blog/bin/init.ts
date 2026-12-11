#!/usr/bin/env node
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENV_EXAMPLE = `# Notion blog sync configuration.
# Copy this file to .env and fill in the values below.
NOTION_TOKEN=
NOTION_DATABASE_ID=
`;

const SETUP_COMMANDS = [
  'pnpm install',
  'cp notion-sync.example.env .env',
  'pnpm --filter @hongthaidotdev/blog sync',
];

/**
 * Scaffolds the Notion sync structure in `targetDir`: the env example, the
 * content directory and three setup commands. Purely local: it only writes
 * files with `fs` and never touches the network.
 */
export function runInit(targetDir: string): void {
  mkdirSync(join(targetDir, 'content'), { recursive: true });
  writeFileSync(join(targetDir, 'notion-sync.example.env'), ENV_EXAMPLE, 'utf8');
  writeFileSync(join(targetDir, 'content', '.gitkeep'), '', 'utf8');

  console.log(`Blog sync scaffolded in ${targetDir}`);
  console.log('Next steps:');
  SETUP_COMMANDS.forEach((command, index) => {
    console.log(`  ${index + 1}. ${command}`);
  });
}

/**
 * Resolves the scaffold target from CLI arguments. A leading `init` token is
 * a subcommand, not a directory: `blog-init` and `blog-init init` both target
 * the current directory, while `blog-init init somewhere` and
 * `blog-init somewhere` target `somewhere`.
 */
export function resolveTargetDir(args: string[], cwd: string = process.cwd()): string {
  const [first, second] = args;
  if (first === 'init') {
    return second ?? cwd;
  }
  return first ?? cwd;
}

/**
 * True when this module is the process entry point. Both sides are realpathed
 * so bin shims (symlinks/junctions under `node_modules/.bin`) still match the
 * module's real location.
 */
export function isDirectRun(
  entry: string | undefined = process.argv[1],
  moduleUrl: string = import.meta.url,
): boolean {
  if (!entry) {
    return false;
  }

  try {
    const entryPath = realpathSync(entry);
    const modulePath = realpathSync(fileURLToPath(moduleUrl));
    return process.platform === 'win32'
      ? entryPath.toLowerCase() === modulePath.toLowerCase()
      : entryPath === modulePath;
  } catch {
    return false;
  }
}

if (isDirectRun()) {
  runInit(resolveTargetDir(process.argv.slice(2)));
}
