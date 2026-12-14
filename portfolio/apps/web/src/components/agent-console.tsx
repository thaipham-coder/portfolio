'use client';

import { useEffect } from 'react';
import { Button } from '@thaipham-coder/ui/components/button';
import { Card, CardContent } from '@thaipham-coder/ui/components/card';
import { Separator } from '@thaipham-coder/ui/components/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@thaipham-coder/ui/components/sheet';
import { ChatView } from '@/components/agent/chat-view';
import { AgentWelcome } from '@/components/agent/agent-welcome';
import { AgentPromptInput } from '@/components/agent/prompt-input';
import { useAgentConsole } from '@/components/agent/use-agent-console';

export type { AgentLike, ChatLike, ChatMessageLike, ChatPartLike } from '@/components/agent/types';

/**
 * One console surface, two presentations: `inline` fills the agent-mode main
 * area, `sheet` is the floating non-modal panel used on regular pages. All
 * conversation state lives in `AgentConsoleProvider`, so switching never
 * resets it.
 */
export function AgentConsole({ variant = 'sheet' }: { variant?: 'inline' | 'sheet' }) {
  const { open, setOpen, thread, value, setValue, submit, busy, error, stop, focusToken } =
    useAgentConsole();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const pressedA = event.code === 'KeyA' || event.key.toLowerCase() === 'a';
      if (!pressedA || !event.shiftKey || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setOpen(true);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setOpen]);

  const panel = (
    <>
      {variant === 'inline' && thread.length === 0 ? (
        <AgentWelcome
          onSubmit={(text) => {
            void submit(text);
          }}
        />
      ) : (
        <ChatView
          items={thread}
          emptyLabel="Chưa có tin nhắn."
          onFollowUp={(text) => {
            void submit(text);
          }}
        />
      )}
      <Separator />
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
    </>
  );

  if (variant === 'inline') {
    return (
      <Card size="sm" className="flex h-full min-h-0 flex-col">
        <CardContent className="flex min-h-0 flex-1 flex-col gap-2">{panel}</CardContent>
      </Card>
    );
  }

  return (
    <>
      <Button
        type="button"
        aria-label="Mở Agent console"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-40 h-11 -translate-x-1/2 rounded-full px-5 shadow-lg"
      >
        Agent
      </Button>
      {/* Non-modal: the console is an auxiliary surface, so the shell (mode
          switch, sidebar) stays reachable while a conversation is open. A
          backdrop would still catch those clicks, so the sheet renders none. */}
      <Sheet open={open} onOpenChange={setOpen} modal={false}>
        <SheetContent className="gap-3" showOverlay={false}>
          <SheetHeader className="pr-8">
            <SheetTitle>Agent console</SheetTitle>
            <SheetDescription>Gõ /help để xem các lệnh, hoặc nhắn cho model.</SheetDescription>
          </SheetHeader>
          <Card size="sm" className="flex min-h-0 flex-1 flex-col">
            <CardContent className="flex min-h-0 flex-1 flex-col gap-2">{panel}</CardContent>
          </Card>
        </SheetContent>
      </Sheet>
    </>
  );
}
