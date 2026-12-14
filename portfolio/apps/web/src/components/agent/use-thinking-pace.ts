'use client';

import { useEffect, useState } from 'react';

/**
 * A minimum "thinking" beat: `true` once `active` has been on for `delayMs`
 * (or immediately when `active` is false). Re-activating starts a new beat.
 */
export function useThinkingPace(active: boolean, delayMs = 600): boolean {
  const [ready, setReady] = useState(!active);
  const [wasActive, setWasActive] = useState(active);

  // Adjusting state during render (guarded by the previous value) is the
  // documented alternative to an effect that only mirrors props into state.
  if (wasActive !== active) {
    setWasActive(active);
    setReady(!active);
  }

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setReady(true), delayMs);
    return () => clearTimeout(timer);
  }, [active, delayMs]);

  return active ? ready : true;
}
