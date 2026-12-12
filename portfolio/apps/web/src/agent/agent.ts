'use client';

import { createAgent } from '@ui-sdk/react/agent';
import { classify } from './policy';

export type Agent = ReturnType<typeof createAgent>;

let agent: Agent | undefined;

/**
 * The page's agent bridge, created once on first use in the browser.
 *
 * Never touch it at module scope: `createAgent` listens to components as they
 * render, so it must not run during server rendering or import.
 */
export function getAgent(): Agent {
  if (typeof window === 'undefined') {
    throw new Error('getAgent() is only available in the browser');
  }

  agent ??= createAgent({
    allow: async (step) => {
      const decision = classify(step);
      if (decision === 'allow') return true;
      if (decision === 'deny') return false;
      // TODO(task-12): show the confirmation dialog and return the person's answer.
      return false;
    },
  });

  return agent;
}
