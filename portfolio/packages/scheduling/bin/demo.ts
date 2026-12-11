#!/usr/bin/env node
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEMO_SCRIPT = `import { generateSlots, toIcs } from '@hongthaidotdev/scheduling';

const availability = {
  timezone: 'America/New_York',
  workdays: [1, 2, 3, 4, 5],
  startHour: 9,
  endHour: 17,
  slotMinutes: 30,
  bufferMinutes: 10,
};

const busy = [{ start: '2026-12-15T15:00:00Z', end: '2026-12-15T16:00:00Z' }];
const slots = generateSlots('2026-12-15', availability, busy);
const open = slots.filter((slot) => slot.available);

console.log(\`Available slots on 2026-12-15: \${open.length}\`);
for (const slot of open) {
  console.log(\`  \${slot.start} -> \${slot.end}\`);
}

const first = open[0];
if (!first) {
  throw new Error('No available slots to book');
}

const ics = toIcs(
  {
    id: 'demo-booking',
    start: first.start,
    end: first.end,
    attendeeEmail: 'demo@example.com',
    meetingUrl: null,
  },
  'Scheduling demo',
);

console.log('\\nCalendar event:\\n');
console.log(ics);
`;

const DEMO_PACKAGE_JSON = `${JSON.stringify(
  {
    name: 'scheduling-demo',
    private: true,
    type: 'module',
    scripts: {
      demo: 'tsx demo.ts',
    },
    dependencies: {
      '@hongthaidotdev/scheduling': 'latest',
    },
    devDependencies: {
      tsx: '^4',
    },
  },
  null,
  2,
)}\n`;

const DEMO_README = `# Scheduling demo

Scaffolded by \`scheduling-demo\` from \`@hongthaidotdev/scheduling\`.

## Create the demo

\`\`\`bash
pnpm dlx @hongthaidotdev/scheduling demo
\`\`\`

## Run

\`\`\`bash
pnpm install && pnpm demo
\`\`\`

\`demo.ts\` generates a day of availability slots and prints an \`.ics\` calendar event.
`;

/**
 * Scaffolds a runnable scheduling demo in `targetDir`: a script that generates
 * slots and exports an ICS event, its package manifest and a README.
 * Purely local: it only writes files with `fs`.
 */
export function runDemo(targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  writeFileSync(join(targetDir, 'demo.ts'), DEMO_SCRIPT, 'utf8');
  writeFileSync(join(targetDir, 'package.json'), DEMO_PACKAGE_JSON, 'utf8');
  writeFileSync(join(targetDir, 'README.md'), DEMO_README, 'utf8');

  console.log(`Scheduling demo scaffolded in ${targetDir}`);
  console.log('Next steps:');
  console.log('  pnpm install && pnpm demo');
}

/**
 * Resolves the scaffold target from CLI arguments. A leading `demo` token is
 * a subcommand, not a directory: `scheduling-demo` and `scheduling-demo demo`
 * both target the current directory, while `scheduling-demo demo somewhere`
 * and `scheduling-demo somewhere` target `somewhere`.
 */
export function resolveTargetDir(args: string[], cwd: string = process.cwd()): string {
  const [first, second] = args;
  if (first === 'demo') {
    return second ?? cwd;
  }
  return first ?? cwd;
}

/**
 * True when this module is the process entry point. Both sides are realpathed
 * so bin shims (symlinks/junctions under `node_modules/.bin`) still match the
 * module's real location.
 */
function isDirectRun(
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
  runDemo(resolveTargetDir(process.argv.slice(2)));
}
