'use client';

import * as React from 'react';
import { Streamdown, type ExtraProps } from 'streamdown';
import { CodeBlock, CodeBlockContent } from '@thaipham-coder/ui/components/code-block';
import { cn } from '@thaipham-coder/ui/lib/utils';

/**
 * Streamdown's default `pre` is a plain `<div>` wrapper that marks fenced code
 * with a `data-block` prop, while inline code is a bare `<code>`. Fenced code
 * goes through the design-system CodeBlock.
 */
function MarkdownCode({
  // react-markdown passes its AST node alongside the element props; keep it out of the DOM.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  node: _node,
  className,
  children,
  ...props
}: React.ComponentProps<'code'> & ExtraProps) {
  if (!('data-block' in props)) {
    return (
      <code className={cn('rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em]', className)} {...props}>
        {children}
      </code>
    );
  }

  return (
    <CodeBlock>
      <CodeBlockContent>{typeof children === 'string' ? children : ''}</CodeBlockContent>
    </CodeBlock>
  );
}

// Streamdown memoizes on `components`, so keep the default stable.
const DEFAULT_COMPONENTS = { code: MarkdownCode };

export function Markdown({ children }: { children: string }) {
  return <Streamdown components={DEFAULT_COMPONENTS}>{children}</Streamdown>;
}
