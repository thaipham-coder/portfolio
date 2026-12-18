import { cn } from '@thaipham-coder/ui/lib/utils';

export type MarkState = 'idle' | 'thinking' | 'writing' | 'stopped';

/**
 * Compact agent mascot: a simple three-lobed face. Idle blinks (CSS keyframes
 * in globals.css), thinking spins slowly, writing looks down, stopped closes
 * its eyes. All motion respects prefers-reduced-motion.
 */
export function Mark({ state = 'idle', className }: { state?: MarkState; className?: string }) {
  const face = state === 'stopped';

  return (
    <svg
      role="img"
      aria-label={`Trợ lý ${state}`}
      data-state={state}
      viewBox="0 0 48 48"
      fill="none"
      className={cn(
        'size-10 shrink-0 text-foreground',
        state === 'thinking' && 'animate-spin [animation-duration:3s] motion-reduce:animate-none',
        className,
      )}
    >
      <g fill="currentColor">
        <circle cx="24" cy="14" r="10.5" />
        <circle cx="15" cy="29" r="10.5" />
        <circle cx="33" cy="29" r="10.5" />
      </g>
      {face ? (
        <g className="stroke-background" strokeWidth="2.6" strokeLinecap="round">
          <path d="M14.5 23h5" />
          <path d="M28.5 23h5" />
          <path d="M20 32h8" />
        </g>
      ) : (
        <>
          <g
            className={cn('fill-background', state === 'writing' && 'translate-y-[1.5px]')}
          >
            <circle
              cx="17.5"
              cy="23"
              r="2.4"
              className={cn(state === 'idle' && 'mark-blink')}
            />
            <circle
              cx="30.5"
              cy="23"
              r="2.4"
              className={cn(state === 'idle' && 'mark-blink')}
            />
          </g>
          <path
            d="M19 31c1.5 2.2 3.4 3.2 5 3.2s3.5-1 5-3.2"
            className="stroke-background"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
