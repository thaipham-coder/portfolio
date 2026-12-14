import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from '@thaipham-coder/ui/components/trace';
import type { ChatPartLike } from './types';

/** One reasoning part: open while the model is still thinking, toggleable after. */
export function ReasoningLine({ part, streaming }: { part: ChatPartLike; streaming: boolean }) {
  const text = part.text ?? '';

  return (
    <Trace>
      <TraceCollapsible defaultOpen={streaming}>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceTitle>{streaming ? 'Đang suy nghĩ...' : 'Suy nghĩ'}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        {text === '' ? null : (
          <TraceCollapsibleContent className="whitespace-pre-wrap">{text}</TraceCollapsibleContent>
        )}
      </TraceCollapsible>
    </Trace>
  );
}
