#!/usr/bin/env node
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEMO_PAGE = `import { ProjectCard } from '@thaipham-coder/ui';

export default function Demo() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold text-slate-900">UI demo</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <ProjectCard
          title="Portfolio site"
          description="A personal site built with Next.js and Tailwind CSS."
          tags={['next.js', 'tailwind']}
          href="https://example.com"
        />
        <ProjectCard
          title="Scheduling"
          description="A booking flow with availability and payments."
          tags={['react', 'typescript']}
        />
      </div>
    </main>
  );
}
`;

const DEMO_PACKAGE_JSON = `${JSON.stringify(
  {
    name: 'ui-demo',
    private: true,
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'vite build',
    },
    dependencies: {
      '@thaipham-coder/ui': 'latest',
      motion: '^15',
      react: '^19',
      'react-dom': '^19',
    },
    devDependencies: {
      '@vitejs/plugin-react': '^5',
      vite: '^7',
    },
  },
  null,
  2,
)}\n`;

const DEMO_INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>UI demo</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/main.tsx"></script>
  </body>
</html>
`;

const DEMO_ENTRY = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import Demo from './demo';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
`;

const DEMO_VITE_CONFIG = `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
});
`;

const DEMO_README = `# UI demo

Scaffolded by \`ui-demo\` from \`@thaipham-coder/ui\`.

## Run

\`\`\`bash
pnpm install && pnpm dev
\`\`\`

\`main.tsx\` mounts \`demo.tsx\`, which renders a pair of \`ProjectCard\` components with Tailwind utility classes.
`;

/**
 * Scaffolds a runnable demo in `targetDir`: a page using `ProjectCard`, the
 * Vite entry (HTML, React mount and config), its package manifest and a README.
 * Purely local: it only writes files with `fs`.
 */
export function runDemo(targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  writeFileSync(join(targetDir, 'demo.tsx'), DEMO_PAGE, 'utf8');
  writeFileSync(join(targetDir, 'main.tsx'), DEMO_ENTRY, 'utf8');
  writeFileSync(join(targetDir, 'index.html'), DEMO_INDEX_HTML, 'utf8');
  writeFileSync(join(targetDir, 'vite.config.ts'), DEMO_VITE_CONFIG, 'utf8');
  writeFileSync(join(targetDir, 'package.json'), DEMO_PACKAGE_JSON, 'utf8');
  writeFileSync(join(targetDir, 'README.md'), DEMO_README, 'utf8');

  console.log(`UI demo scaffolded in ${targetDir}`);
  console.log('Next steps:');
  console.log('  pnpm install && pnpm dev');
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
  runDemo(process.argv[2] ?? process.cwd());
}
