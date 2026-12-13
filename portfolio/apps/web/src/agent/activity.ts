import type { ConsoleCommand } from '@/agent/console-parser';

/** Vietnamese labels for every stage of one console turn. */
export const ACTIVITY_LABELS = {
  collecting: 'Đang lấy dữ liệu trang...',
  preparing: 'Đang chuẩn bị nội dung',
  rendering: 'Đang dựng giao diện',
  done: 'Hoàn tất',
  error: 'Có lỗi xảy ra',
} as const;

export type ActivityStage = keyof typeof ACTIVITY_LABELS;

export interface ActivityEvent {
  stage: ActivityStage;
  label: string;
  detail?: string;
}

/**
 * The stages one command goes through, in order. Pure: every command kind is
 * mapped, and commands that only touch the console log (`help`, `clear`) or
 * fail before running (`error`) have no stages.
 */
export function planForCommand(command: ConsoleCommand): readonly ActivityStage[] {
  switch (command.kind) {
    case 'snapshot':
    case 'query':
      return ['collecting', 'done'];
    case 'act':
      return ['preparing', 'rendering', 'done'];
    case 'help':
    case 'clear':
    case 'error':
      return [];
  }
}

interface ActivityLog {
  events(): readonly ActivityEvent[];
  push(stage: ActivityStage, detail?: string): void;
  subscribe(listener: (events: readonly ActivityEvent[]) => void): () => void;
}

/**
 * In-memory activity timeline. Each push appends one labelled event and hands
 * the new snapshot to every subscriber; `events()` returns that same snapshot.
 */
export function createActivityLog(): ActivityLog {
  let events: readonly ActivityEvent[] = [];
  const listeners = new Set<(events: readonly ActivityEvent[]) => void>();

  return {
    events: () => events,
    push(stage, detail) {
      const event: ActivityEvent =
        detail === undefined
          ? { stage, label: ACTIVITY_LABELS[stage] }
          : { stage, label: ACTIVITY_LABELS[stage], detail };
      events = [...events, event];
      for (const listener of [...listeners]) listener(events);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
