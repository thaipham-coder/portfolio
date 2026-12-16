import { describeToolPart } from '@/agent/model/tool-parts';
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

/**
 * A tool output split for display: the human-readable `summary` stays on the
 * row, the rest is raw payload for the technical-details toggle. Legacy
 * outputs without a summary keep their whole value as payload.
 */
function readOutput(output: unknown): { summary?: string; detail?: string } {
  if (typeof output !== 'object' || output === null || Array.isArray(output)) {
    return output === undefined ? {} : { detail: format(output) };
  }
  const { summary, ...payload } = output as Record<string, unknown>;
  return {
    summary: typeof summary === 'string' ? summary : undefined,
    detail: Object.keys(payload).length === 0 ? undefined : format(payload),
  };
}

function Dot({ className }: { className: string }) {
  return <span className={cn('size-1.5 shrink-0 rounded-full', className)} />;
}

/** Dot colour for each tone `describeToolPart` can return. */
const TONE_DOT = {
  muted: 'bg-muted-foreground',
  running: 'bg-primary',
  success: 'bg-primary',
  error: 'bg-destructive',
} as const;

/**
 * One tool part as a Trace row, labelled from the AI SDK part state.
 * Approval requests stay outside `Trace` as an `Item` without Approve/Deny
 * buttons: the AlertDialog is the only gate.
 */
export function ToolLine({ part }: { part: ChatPartLike; streaming: boolean }) {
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

  const described = describeToolPart(part);
  const dot = <Dot className={TONE_DOT[described.tone]} />;

  if (part.state === 'input-streaming' || part.state === 'input-available') {
    return (
      <Trace>
        <TraceLine status="running">
          <TraceIcon>{dot}</TraceIcon>
          <TraceTitle>{described.label}</TraceTitle>
        </TraceLine>
      </Trace>
    );
  }

  if (part.state === 'output-available') {
    const { summary, detail } = readOutput(part.output);
    return (
      <Trace>
        <TraceLine>
          <TraceIcon>{dot}</TraceIcon>
          <TraceTitle>{described.label}</TraceTitle>
          {summary === undefined ? null : (
            <span className="min-w-0 truncate text-muted-foreground/70">{summary}</span>
          )}
        </TraceLine>
        {detail === undefined ? null : (
          <TraceCollapsible defaultOpen={false}>
            <TraceCollapsibleTrigger>
              <TraceTitle>Chi tiết kỹ thuật</TraceTitle>
            </TraceCollapsibleTrigger>
            <TraceCollapsibleContent>
              <CodeBlock size="sm">
                <CodeBlockContent>{detail}</CodeBlockContent>
              </CodeBlock>
            </TraceCollapsibleContent>
          </TraceCollapsible>
        )}
      </Trace>
    );
  }

  if (part.state === 'output-error') {
    return (
      <Trace>
        <TraceLine status="error" className="flex-wrap">
          <TraceIcon>{dot}</TraceIcon>
          <TraceTitle>{described.label}</TraceTitle>
          {described.detail === undefined ? null : (
            <span className="block w-full min-w-0 overflow-x-auto font-mono text-xs whitespace-pre-wrap">
              {described.detail}
            </span>
          )}
        </TraceLine>
      </Trace>
    );
  }

  return (
    <Trace>
      <TraceLine status={described.tone === 'error' ? 'error' : undefined}>
        <TraceIcon>{dot}</TraceIcon>
        <TraceTitle>{described.label}</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
