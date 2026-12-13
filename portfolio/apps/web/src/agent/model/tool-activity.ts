import { ACTIVITY_LABELS, type ActivityEvent, type ActivityStage } from '@/agent/activity';

/** The fields of an AI SDK tool part the console reads. */
export interface ToolPartLike {
  state?: string;
  approval?: { approved?: boolean };
  errorText?: string;
}

/**
 * Activity stage for one AI SDK tool part state.
 *
 * The approval states (`approval-requested`, `approval-responded`,
 * `output-denied`) and any future state carry no stage, so they map to
 * `null`; `toolPartEvent` still labels them.
 */
export function stageFromToolPart(part: { state: string }): ActivityStage | null {
  switch (part.state) {
    case 'input-streaming':
      return 'preparing';
    case 'input-available':
      return 'rendering';
    case 'output-available':
      return 'done';
    case 'output-error':
      return 'error';
    default:
      return null;
  }
}

/**
 * Timeline event for one tool part. Every state the AI SDK emits gets a
 * label, including the approval flow and an error's `errorText` as detail.
 */
export function toolPartEvent(part: ToolPartLike): ActivityEvent {
  const stage = part.state === undefined ? null : stageFromToolPart({ state: part.state });

  if (stage !== null) {
    return part.errorText === undefined
      ? { stage, label: ACTIVITY_LABELS[stage] }
      : { stage, label: ACTIVITY_LABELS[stage], detail: part.errorText };
  }

  switch (part.state) {
    case 'approval-requested':
      return { stage: 'preparing', label: 'Chờ xác nhận' };
    case 'approval-responded':
      return part.approval?.approved === false
        ? { stage: 'error', label: 'Đã từ chối' }
        : { stage: 'done', label: 'Đã xác nhận' };
    case 'output-denied':
      return { stage: 'error', label: 'Đã từ chối' };
    default:
      return { stage: 'preparing', label: part.state ?? 'Đang xử lý' };
  }
}
