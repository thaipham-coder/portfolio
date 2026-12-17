import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from '@thaipham-coder/ui/components/trace';
import type { ChatPartLike } from './types';

/**
 * One reasoning part: always collapsed. While the model is still thinking only
 * the label shows; the text itself stays behind the toggle, so internal
 * reasoning never lands in the chat by default.
 */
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
