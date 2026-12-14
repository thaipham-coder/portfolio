import { toolPartEvent } from '@/agent/model/tool-activity';
import { CodeBlock, CodeBlockContent } from '@thaipham-coder/ui/components/code-block';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@thaipham-coder/ui/components/item';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@thaipham-coder/ui/components/trace';
import { cn } from '@thaipham-coder/ui/lib/utils';
import type { ChatPartLike } from './types';

/** JSON for anything a tool returned, with plain strings kept readable. */
function format(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

function Dot({ className }: { className: string }) {
  return <span className={cn('size-1.5 shrink-0 rounded-full', className)} />;
}

/**
 * One tool part as a Trace row. Approval requests stay outside `Trace` as an
 * `Item` without Approve/Deny buttons: the AlertDialog is the only gate.
 */
export function ToolLine({ part, streaming }: { part: ChatPartLike; streaming: boolean }) {
  if (part.state === 'approval-requested') {
    return (
      <Item variant="muted" size="sm">
        <ItemContent>
          <ItemTitle>Chờ xác nhận</ItemTitle>
          <ItemDescription>Hộp thoại xác nhận sẽ mở trước khi thao tác chạy.</ItemDescription>
        </ItemContent>
      </Item>
    );
  }

  const event = toolPartEvent(part);

  if (part.state === 'input-streaming' || part.state === 'input-available') {
    return (
      <Trace>
        <TraceLine status="running">
          <TraceIcon>
            <Dot className="bg-primary" />
          </TraceIcon>
          <TraceTitle>Đang chạy ...</TraceTitle>
        </TraceLine>
      </Trace>
    );
  }

  if (part.state === 'output-available') {
    return (
      <Trace>
        <TraceCollapsible defaultOpen={streaming}>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceIcon>
                <Dot className="bg-primary" />
              </TraceIcon>
              <TraceTitle>{event.label}</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <CodeBlock size="sm">
              <CodeBlockContent>{format(part.output)}</CodeBlockContent>
            </CodeBlock>
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
    );
  }

  if (part.state === 'output-error') {
    return (
      <Trace>
        <TraceLine status="error" className="flex-wrap">
          <TraceIcon>
            <Dot className="bg-destructive" />
          </TraceIcon>
          <TraceTitle>{event.label}</TraceTitle>
          {part.errorText === undefined ? null : (
            <span className="block w-full min-w-0 overflow-x-auto font-mono text-xs whitespace-pre-wrap">
              {part.errorText}
            </span>
          )}
        </TraceLine>
      </Trace>
    );
  }

  const failed = event.stage === 'error';

  return (
    <Trace>
      <TraceLine status={failed ? 'error' : undefined}>
        <TraceIcon>
          <Dot className={failed ? 'bg-destructive' : 'bg-primary'} />
        </TraceIcon>
        <TraceTitle>{event.label}</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
