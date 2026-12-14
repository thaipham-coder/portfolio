import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Markdown } from '@/components/agent/markdown';

it('renders text and fenced code through CodeBlock', () => {
  const html = renderToStaticMarkup(<Markdown>{'Hello **world**\n\n```ts\nconst x = 1\n```'}</Markdown>);
  expect(html).toContain('world');
  expect(html).toContain('const x = 1');
  expect(html).toContain('data-slot="code-block"');
  // Streamdown's `pre` wrapper is a plain div (it only injects `data-block`),
  // so the design-system CodeBlock must own the only <pre> in the output.
  expect(html.match(/<pre/g)).toHaveLength(1);
  expect(html.match(/data-slot="code-block"/g)).toHaveLength(1);
  expect(html).toMatch(/data-slot="code-block"[\s\S]*<pre data-slot="code-block-content"[\s\S]*const x = 1/);
});
