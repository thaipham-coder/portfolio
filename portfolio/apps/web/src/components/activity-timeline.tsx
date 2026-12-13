import { cn } from '@thaipham-coder/ui/lib/utils';
import type { ActivityEvent, ActivityStage } from '@/agent/activity';

const STAGE_DOT: Record<ActivityStage, string> = {
  collecting: 'bg-muted-foreground',
  preparing: 'bg-muted-foreground',
  rendering: 'bg-primary',
  done: 'bg-primary',
  error: 'bg-destructive',
};

const STAGE_TEXT: Record<ActivityStage, string> = {
  collecting: 'text-muted-foreground',
  preparing: 'text-muted-foreground',
  rendering: 'text-foreground',
  done: 'text-foreground',
  error: 'text-destructive',
};

/** One command's activity events, oldest first, as a compact timeline. */
export function ActivityTimeline({ events }: { events: readonly ActivityEvent[] }) {
  if (events.length === 0) return null;

  return (
    <ol aria-label="Hoạt động console" className="flex flex-col gap-1.5">
      {events.map((event, index) => (
        <li key={index} className="flex gap-2">
          <span
            aria-hidden
            className={cn('mt-1 size-1.5 shrink-0 rounded-full', STAGE_DOT[event.stage])}
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className={cn('text-xs', STAGE_TEXT[event.stage])}>{event.label}</span>
            {event.detail === undefined ? null : (
              <pre className="overflow-x-auto text-xs break-words whitespace-pre-wrap text-muted-foreground">
                {event.detail}
              </pre>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
