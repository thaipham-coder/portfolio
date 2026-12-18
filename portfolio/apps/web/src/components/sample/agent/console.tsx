'use client';

import { useEffect, useRef } from 'react';
import { Message, MessageContent } from '@thaipham-coder/ui/components/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@thaipham-coder/ui/components/message-scroller';
import { Mark, type MarkState } from '@/components/agent/mark';
import type { ThreadItem } from '@/components/agent/types';
import { useAgentConsole } from '@/components/agent/use-agent-console';
import { SampleComposer } from './composer';
import { SampleTurn } from './turn';
import { SampleWelcome } from './welcome';

const RUNNING_TOOL_STATES = new Set(['input-streaming', 'input-available']);

/** Label + mascot state for the in-thread status row; null when idle. */
function statusFor(
  items: readonly ThreadItem[],
  busy: boolean,
): { label: string; state: MarkState } | null {
  if (!busy) return null;
  let hasRunningTool = false;
  let hasStreamingText = false;
  for (const item of items) {
    if (item.kind !== 'chat') continue;
    for (const part of item.message.parts) {
      if (part.type.startsWith('tool-') && part.state && RUNNING_TOOL_STATES.has(part.state)) {
        hasRunningTool = true;
      }
      if (part.type === 'text' && part.state === 'streaming' && part.text) {
        hasStreamingText = true;
      }
    }
  }
  if (hasRunningTool) return { label: 'Đang chạy…', state: 'thinking' };
  if (hasStreamingText) return { label: 'Đang viết…', state: 'writing' };
  return { label: 'Đang suy nghĩ…', state: 'thinking' };
}

/** Index of the newest assistant message, or -1; only it offers follow-ups. */
function lastAssistantIndex(items: readonly ThreadItem[]): number {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index];
    if (item.kind === 'chat' && item.message.role === 'assistant') return index;
  }
  return -1;
}

/**
 * The sample's chat surface on the app's own agent: same state from
 * `useAgentConsole`, the sample's layout for welcome, thread and composer.
 */
export function SampleAgentConsole() {
  const {
    thread,
    value,
    setValue,
    submit,
    busy,
    error,
    stop,
    focusToken,
    focusPrompt,
    onOpenBooking,
  } = useAgentConsole();

  // The input is rendered at two tree positions (inside the empty welcome and
  // pinned below the thread), so the first message remounts it and drops focus.
  const previousThreadLength = useRef(thread.length);
  useEffect(() => {
    if (previousThreadLength.current === 0 && thread.length > 0) focusPrompt();
    previousThreadLength.current = thread.length;
  }, [thread.length, focusPrompt]);

  // The welcome hint promises "/ to type"; the shortcut lives here.
  useEffect(() => {
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== '/') return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      focusPrompt();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusPrompt]);

  const composer = (
    <SampleComposer
      value={value}
      onValueChange={setValue}
      onSubmit={() => {
        void submit();
      }}
      busy={busy}
      onStop={stop}
      focusToken={focusToken}
    />
  );

  if (thread.length === 0) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <SampleWelcome
          onSubmit={(text) => {
            void submit(text);
          }}
        >
          {composer}
        </SampleWelcome>
      </div>
    );
  }

  const newestAssistant = lastAssistantIndex(thread);
  const status = statusFor(thread, busy);

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1">
        <MessageScrollerProvider autoScroll>
          <MessageScroller>
            <MessageScrollerViewport aria-label="Hội thoại">
              <MessageScrollerContent className="mx-auto w-full max-w-2xl gap-8 px-4 pt-8 pb-48">
                {thread.map((item, index) => (
                  <SampleTurn
                    key={item.id}
                    item={item}
                    lastAssistant={index === newestAssistant}
                    busy={busy}
                    onFollowUp={(text) => {
                      void submit(text);
                    }}
                    onOpenBooking={onOpenBooking}
                  />
                ))}
                {status ? (
                  <Message align="start">
                    <MessageContent>
                      <div role="status" className="flex items-center gap-2 text-muted-foreground">
                        <Mark state={status.state} className="size-5" />
                        <span>{status.label}</span>
                      </div>
                    </MessageContent>
                  </Message>
                ) : null}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton direction="end" aria-label="Cuộn xuống dưới cùng" className="z-20" />
          </MessageScroller>
        </MessageScrollerProvider>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-background from-60% to-transparent px-4 pt-10 pb-3">
        <div className="pointer-events-auto mx-auto w-full max-w-2xl">
          {error ? (
            <p className="mb-2 text-xs text-destructive">
              Model gặp lỗi; gõ lệnh vẫn chạy bình thường.
            </p>
          ) : null}
          {composer}
          <p className="mt-2 text-center text-[11px] text-subtle">
            Câu trả lời do AI tạo từ portfolio của Hồng Thái và có thể chưa chính xác.
          </p>
        </div>
      </div>
    </div>
  );
}
