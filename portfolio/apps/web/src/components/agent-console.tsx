'use client';

import { Separator } from '@thaipham-coder/ui/components/separator';
import { ChatView } from '@/components/agent/chat-view';
import { AgentWelcome } from '@/components/agent/agent-welcome';
import { AgentPromptInput } from '@/components/agent/prompt-input';
import { useAgentConsole } from '@/components/agent/use-agent-console';

export type { AgentLike, ChatLike, ChatMessageLike, ChatPartLike } from '@/components/agent/types';

/**
 * The console's one surface: the agent-mode main area. All conversation state
 * lives in `AgentConsoleProvider`, so unmounting it (switching mode) never
 * resets the thread. The prompt input sits in the centered empty state, then
 * pins to the bottom once the thread has content.
 */
export function AgentConsole() {
  const { thread, value, setValue, submit, busy, error, stop, focusToken } = useAgentConsole();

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
              onFollowUp={(text) => {
                void submit(text);
              }}
            />
          </div>
          <Separator />
          {promptInput}
        </>
      )}
    </div>
  );
}
