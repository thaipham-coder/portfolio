type Timing = { startedAt: number; doneAt?: number; sawUnsettled: boolean };

// Keyed by message id, not object identity: the AI SDK replaces the message
// object on each streamed chunk. Module-level so switching mode (which
// unmounts the chat view) does not lose the measurement.
const timings = new Map<string, Timing>();

/**
 * Records when an assistant message started and settled. `sawUnsettled` comes
 * from the message's own parts, never from the global chat status: a restored
 * (already settled) message rendered during someone else's busy turn must stay
 * duration-less. `busy` only gates stamping the finish, so a tool output that
 * lands before the final text cannot be mistaken for the end.
 */
export function trackActivity(
  messageId: string,
  settled: boolean,
  busy: boolean,
): { durationMs?: number } {
  let timing = timings.get(messageId);
  if (!timing) {
    timing = { startedAt: Date.now(), sawUnsettled: false };
    timings.set(messageId, timing);
  }
  if (!settled) timing.sawUnsettled = true;
  if (settled && !busy && timing.sawUnsettled && timing.doneAt === undefined) {
    timing.doneAt = Date.now();
  }
  return {
    durationMs: timing.doneAt === undefined ? undefined : timing.doneAt - timing.startedAt,
  };
}

/** The one summary line shown under a finished answer. */
export function formatActivity(durationMs: number | undefined, toolCount: number): string {
  const tools = `${toolCount} công cụ`;
  return durationMs === undefined
    ? `Đã xong · ${tools}`
    : `Đã xong · ${(durationMs / 1000).toFixed(1)}s · ${tools}`;
}
