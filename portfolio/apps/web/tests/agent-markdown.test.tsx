import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Markdown } from '@/components/agent/markdown';

it('renders text and fenced code through CodeBlock', () => {
  const html = renderToStaticMarkup(<Markdown>{'Hello **world**\n\n```ts\nconst x = 1\n```'}</Markdown>);
  expect(html).toContain('world');
  expect(html).toContain('const x = 1');
  expect(html).toContain('data-slot="code-block"');
});
