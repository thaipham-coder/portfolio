export interface AgentStepView {
  component?: string;
  action: string;
  confirm?: string;
}

export type PolicyDecision = 'allow' | 'confirm' | 'deny';

interface PolicyRule {
  component: string;
  action: string;
  decision: Exclude<PolicyDecision, 'deny'>;
}

const RULES: readonly PolicyRule[] = [
  { component: 'theme', action: 'setValue', decision: 'allow' },
  { component: 'project-filter', action: 'clear', decision: 'allow' },
  { component: 'project-filter', action: 'setValue', decision: 'allow' },
  { component: 'booking', action: 'open', decision: 'allow' },
  { component: 'booking', action: 'close', decision: 'allow' },
  { component: 'booking', action: 'setTime', decision: 'allow' },
  { component: 'booking', action: 'setDate', decision: 'allow' },
  { component: 'booking', action: 'setName', decision: 'allow' },
  { component: 'booking', action: 'setEmail', decision: 'allow' },
  { component: 'booking', action: 'setNotes', decision: 'allow' },
  { component: 'booking', action: 'reset', decision: 'allow' },
  { component: 'booking-submit', action: 'submit', decision: 'confirm' },
  { component: 'site-nav', action: 'navigate', decision: 'allow' },
  { component: 'site-nav', action: 'openExternal', decision: 'allow' },
];

/**
 * Guardrail policy for agent steps (design §7.3).
 *
 * - `expect` is always allowed: it only observes, it never changes the page.
 * - An explicit `confirm` on the step upgrades any other rule to `confirm`.
 * - Everything unmatched is denied.
 */
export function classify(step: AgentStepView): PolicyDecision {
  if (step.action === 'expect') return 'allow';
  if (step.confirm !== undefined) return 'confirm';

  const rule = RULES.find(
    (candidate) => candidate.component === step.component && candidate.action === step.action,
  );
  return rule?.decision ?? 'deny';
}

export function webmcpAllow(step: AgentStepView): boolean {
  return classify(step) === 'allow';
}
