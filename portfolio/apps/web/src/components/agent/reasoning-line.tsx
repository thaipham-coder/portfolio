import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from '@thaipham-coder/ui/components/trace';
import type { ChatPartLike } from './types';

/** One reasoning part: a label, with the text behind a closed toggle. */
export function ReasoningLine({ part, streaming }: { part: ChatPartLike; streaming: boolean }) {
  const text = part.text ?? '';

  return (
    <Trace>
      <TraceCollapsible defaultOpen={false}>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceTitle>{streaming ? 'Đang suy nghĩ...' : 'Suy nghĩ'}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        {streaming || text === '' ? null : (
          <TraceCollapsibleContent className="whitespace-pre-wrap">{text}</TraceCollapsibleContent>
        )}
      </TraceCollapsible>
    </Trace>
  );
}
