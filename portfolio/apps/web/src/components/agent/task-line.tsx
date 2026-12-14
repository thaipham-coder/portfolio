import type { ActivityEvent, ActivityStage } from '@/agent/activity';
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@thaipham-coder/ui/components/trace';
import { cn } from '@thaipham-coder/ui/lib/utils';

const STAGE_DOT: Record<ActivityStage, string> = {
  collecting: 'bg-muted-foreground',
  preparing: 'bg-muted-foreground',
  rendering: 'bg-primary',
  done: 'bg-primary',
  error: 'bg-destructive',
};

const STAGE_STATUS: Record<ActivityStage, 'running' | 'error' | 'pending' | undefined> = {
  collecting: 'pending',
  preparing: 'pending',
  rendering: 'running',
  done: undefined,
  error: 'error',
};

/** One command's activity events, oldest first, as Trace lines. */
export function TaskLine({ events }: { events: readonly ActivityEvent[] }) {
  if (events.length === 0) return null;

  return (
    <Trace>
      {events.map((event, index) => (
        <TraceLine key={index} status={STAGE_STATUS[event.stage]} className="flex-wrap">
          <TraceIcon>
            <span className={cn('size-1.5 shrink-0 rounded-full', STAGE_DOT[event.stage])} />
          </TraceIcon>
          <TraceTitle>{event.label}</TraceTitle>
          {event.detail === undefined ? null : (
            <span className="block w-full min-w-0 overflow-x-auto font-mono text-xs whitespace-pre-wrap text-muted-foreground">
              {event.detail}
            </span>
          )}
        </TraceLine>
      ))}
    </Trace>
  );
}
