#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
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

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath && invokedPath === fileURLToPath(import.meta.url)) {
  runInit(process.argv[2] ?? process.cwd());
}
