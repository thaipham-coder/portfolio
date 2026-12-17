'use client';

import { useEffect, useRef } from 'react';
import { Separator } from '@thaipham-coder/ui/components/separator';
import { ChatView } from '@/components/agent/chat-view';
import { AgentWelcome } from '@/components/agent/agent-welcome';
import { AgentPromptInput } from '@/components/agent/prompt-input';
import { useAgentConsole } from '@/components/agent/use-agent-console';

export type { ChatLike, ChatMessageLike, ChatPartLike } from '@/components/agent/types';

/**
 * The console's one surface: the agent-mode main area. All conversation state
 * lives in `AgentConsoleProvider`, so unmounting it (switching mode) never
 * resets the thread. The prompt input sits in the centered empty state, then
 * pins to the bottom once the thread has content.
 */
export function AgentConsole() {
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
  // Refocus on the 0 → 1 thread transition.
  const previousThreadLength = useRef(thread.length);
  useEffect(() => {
    if (previousThreadLength.current === 0 && thread.length > 0) focusPrompt();
    previousThreadLength.current = thread.length;
  }, [thread.length, focusPrompt]);

  // The welcome hint promises "/ to type"; the shortcut lives here. Keys typed
  // into an editable element must reach it untouched.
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

  const promptInput = (
    <AgentPromptInput
      value={value}
      onValueChange={setValue}
      onSubmit={() => {
        void submit();
      }}
      busy={busy}
      error={error}
      onStop={stop}
      focusToken={focusToken}
    />
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {thread.length === 0 ? (
        <AgentWelcome
          onSubmit={(text) => {
            void submit(text);
          }}
        >
          {promptInput}
        </AgentWelcome>
      ) : (
        <>
          <div className="min-h-0 flex-1">
            <ChatView
              items={thread}
              emptyLabel="Chưa có tin nhắn."
              busy={busy}
              onOpenBooking={onOpenBooking}
              onFollowUp={(text) => {
                void submit(text);
              }}
            />
          </div>
          <Separator />
          <div className="mx-auto w-full max-w-2xl">{promptInput}</div>
        </>
      )}
    </div>
  );
}
