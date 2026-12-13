/** The attribute each controlled primitive puts on its root, with its ref. */
const REF_ATTR = 'data-agent-ref';

/** The transient marker the highlight helper sets and clears. */
const ACTIVE_ATTR = 'data-agent-active';

const DEFAULT_DURATION_MS = 600;

let timer: ReturnType<typeof setTimeout> | undefined;
let highlighted: Element[] = [];

/**
 * Marks every element whose `data-agent-ref` equals `ref` with
 * `data-agent-active` for `durationMs` (600 by default), replacing any
 * highlight already showing.
 */
export function highlightAgentTarget(ref: string, durationMs = DEFAULT_DURATION_MS): void {
  clearAgentHighlights();

  const targets = Array.from(document.querySelectorAll(`[${REF_ATTR}]`)).filter(
    (element) => element.getAttribute(REF_ATTR) === ref,
  );
  for (const element of targets) {
    element.setAttribute(ACTIVE_ATTR, '');
  }

  highlighted = targets;
  timer = setTimeout(clearAgentHighlights, durationMs);
}

/** Removes the active highlight, if any, and cancels its timer. */
export function clearAgentHighlights(): void {
  if (timer !== undefined) {
    clearTimeout(timer);
    timer = undefined;
  }
  for (const element of highlighted) {
    element.removeAttribute(ACTIVE_ATTR);
  }
  highlighted = [];
}
