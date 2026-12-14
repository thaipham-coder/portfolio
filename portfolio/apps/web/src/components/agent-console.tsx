'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from 'ai';
import { Badge } from '@thaipham-coder/ui/components/badge';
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
import { createActivityLog, planForCommand } from '@/agent/activity';
import { getAgent } from '@/agent/agent';
import { parseConsoleCommand, type ConsoleCommand } from '@/agent/console-parser';
import { highlightAgentTarget } from '@/agent/highlight';
import { toConsoleCommand } from '@/agent/model/tools';
import { ChatView } from '@/components/agent/chat-view';
import { AgentPromptInput } from '@/components/agent/prompt-input';
import type { AgentLike, ChatLike, ChatMessageLike, ThreadItem } from '@/components/agent/types';

export type { AgentLike, ChatLike, ChatMessageLike, ChatPartLike } from '@/components/agent/types';

/** One tool call the model asked the client to run. */
type ToolCallLike = {
  toolCallId: string;
  toolName: string;
  input: unknown;
};

/** Result of running one console command, for callers that need it. */
type CommandOutcome =
  | { status: 'ok'; detail: string }
  | { status: 'error'; detail: string };

const HELP = [
  '/snapshot — liệt kê component trên trang',
  '/query <text> — tìm component theo tên',
  '/go home|experience|blog|book|how-it-works - open page',
  '/go post <slug> - open blog post',
  '/go project <slug> - open project',
  '/open github|notion|meeting - open external link',
  '/act theme light|dark|system',
  '/act filter <tag>',
  '/act book date YYYY-MM-DD',
  '/act book time HH:mm',
  '/act book open|close|reset',
  '/act book name|email|notes <text>',
  '/act book submit',
  '/help — danh sách lệnh',
  '/clear — xóa log',
].join('\n');

/** JSON for anything the agent returns, with plain strings kept readable. */
function format(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Errors are shown as JSON in the log instead of escaping the console. */
function formatError(error: unknown): string {
  if (error instanceof Error) {
    return JSON.stringify({ name: error.name, message: error.message }, null, 2);
  }
  return format(error);
}

/** `act` reports a refused change as `{ ok: false }`; only real changes deserve a highlight. */
function actRefused(result: unknown): boolean {
  return typeof result === 'object' && result !== null && 'ok' in result && result.ok === false;
}

/**
 * Runs one model tool call through the same command path as the typed form,
 * then reports the result back to the chat.
 *
 * `addToolOutput` is deliberately not awaited: the AI SDK asks for it to be
 * fire-and-forget inside `onToolCall`, but it must only be called once the
 * command (including a booking confirmation) has resolved.
 */
async function handleToolCall({
  toolCall,
  run,
  addToolOutput,
}: {
  toolCall: ToolCallLike;
  run: (raw: string, command: ConsoleCommand) => Promise<CommandOutcome>;
  addToolOutput: ChatLike['addToolOutput'];
}): Promise<void> {
  const outcome = await run(
    toolCall.toolName,
    toConsoleCommand(toolCall.toolName, toolCall.input),
  );

  if (outcome.status === 'ok') {
    addToolOutput({
      tool: toolCall.toolName,
      toolCallId: toolCall.toolCallId,
      output: outcome.detail,
    });
  } else {
    addToolOutput({
      tool: toolCall.toolName,
      toolCallId: toolCall.toolCallId,
      state: 'output-error',
      errorText: outcome.detail,
    });
  }
}

/**
 * Whether two message lists are the same. A re-render alone must not resync the
 * thread, otherwise a `useChat` result with fresh array identity loops forever.
 * The AI SDK keeps unchanged messages referentially stable, so per-message
 * identity is enough to spot a streamed update.
 */
function sameMessages(
  next: readonly ChatMessageLike[],
  previous: readonly ChatMessageLike[] | undefined,
): boolean {
  if (next === previous) return true;
  if (!previous || next.length !== previous.length) return false;
  return next.every((message, index) => message === previous[index]);
}

/**
 * Mirrors the live model messages into the thread: a new message is appended
 * once, and a streamed message keeps updating under its id.
 */
function syncMessages(
  thread: ThreadItem[],
  messages: readonly ChatMessageLike[],
): ThreadItem[] {
  let next = thread;
  for (const message of messages) {
    const id = `chat:${message.id}` as const;
    const index = next.findIndex((item) => item.id === id);
    if (index === -1) {
      if (next === thread) next = [...thread];
      next.push({ kind: 'chat', id, message });
    } else if (next[index].kind === 'chat' && next[index].message !== message) {
      if (next === thread) next = [...thread];
      next[index] = { kind: 'chat', id, message };
    }
  }
  return next;
}

export function AgentConsole({
  agent,
  defaultOpen = false,
  chat,
}: {
  agent?: AgentLike;
  defaultOpen?: boolean;
  chat?: ChatLike;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [thread, setThread] = useState<ThreadItem[]>([]);
  const [value, setValue] = useState('');
  const nextEntryId = useRef(0);
  const addToolOutput = useRef<ChatLike['addToolOutput']>(() => {});
  const setChatMessages = useRef<ChatLike['setMessages']>(() => {});

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const pressedA = event.code === 'KeyA' || event.key.toLowerCase() === 'a';
      if (!pressedA || !event.shiftKey || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setOpen(true);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  /**
   * Runs one parsed command (typed or from a tool call), recording its
   * activity in the thread. Resolves with the outcome so tool calls can
   * report it back to the model.
   */
  const runCommand = useCallback(
    async (raw: string, command: ConsoleCommand): Promise<CommandOutcome> => {
      if (command.kind === 'clear') {
        setThread([]);
        setChatMessages.current([]);
        return { status: 'ok', detail: '' };
      }

      const id = nextEntryId.current;
      nextEntryId.current += 1;
      const itemId = `cmd:${id}` as const;
      setThread((current) => [
        ...current,
        { kind: 'command', id: itemId, command: raw, events: [] },
      ]);

      const log = createActivityLog();
      const unsubscribe = log.subscribe((events) => {
        setThread((current) =>
          current.map((item) => (item.id === itemId ? { ...item, events } : item)),
        );
      });

      try {
        if (command.kind === 'help') {
          log.push('done', HELP);
          return { status: 'ok', detail: HELP };
        }
        if (command.kind === 'error') {
          log.push('error', command.message);
          return { status: 'error', detail: command.message };
        }

        const stages = planForCommand(command);
        log.push(stages[0]);

        const active = agent ?? getAgent();
        let result: unknown;
        if (command.kind === 'snapshot') {
          result = active.snapshot();
        } else if (command.kind === 'query') {
          result = await active.query({ text: command.text });
        } else {
          result = await active.act({ steps: command.steps });
        }

        for (const stage of stages.slice(1, -1)) log.push(stage);
        const refused = actRefused(result);
        const detail = format(result);
        log.push(refused ? 'error' : stages[stages.length - 1], detail);

        if (command.kind === 'act' && !refused) {
          highlightAgentTarget(command.steps[0].ref);
        }

        return refused ? { status: 'error', detail } : { status: 'ok', detail };
      } catch (error) {
        const detail = formatError(error);
        log.push('error', detail);
        return { status: 'error', detail };
      } finally {
        unsubscribe();
      }
    },
    [agent],
  );

  // The hook is always called; `chat` only replaces its result in tests.
  const realChat = useChat({
    transport: new DefaultChatTransport({ api: '/api/agent-chat' }),
    onToolCall: ({ toolCall }) => {
      void handleToolCall({
        toolCall,
        run: runCommand,
        addToolOutput: addToolOutput.current,
      });
    },
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  });

  const activeChat: ChatLike = chat ?? {
    // Read the fields one by one instead of spreading the hook result: its
    // `id` getter generates an id with `Math.random()`, which Next refuses to
    // evaluate during the prerender of a client component.
    messages: realChat.messages,
    sendMessage: realChat.sendMessage,
    addToolOutput: realChat.addToolOutput,
    status: realChat.status,
    // `useChat` types `setMessages` with mutable UIMessage parts; the console
    // only ever resets the whole thread with an empty list.
    setMessages: (nextMessages) => realChat.setMessages(nextMessages as UIMessage[]),
  };
  const messages = activeChat.messages;

  useEffect(() => {
    addToolOutput.current = (options) => activeChat.addToolOutput(options);
    setChatMessages.current = (nextMessages) => activeChat.setMessages(nextMessages);
  });

  // Model messages join the same thread as typed commands, in arrival order;
  // a streamed message keeps updating under its id. Adjusting state during
  // render (guarded by the previous value) is the documented alternative to an
  // effect that only mirrors props into state.
  const [syncedMessages, setSyncedMessages] = useState<readonly ChatMessageLike[] | undefined>();
  if (!sameMessages(messages, syncedMessages)) {
    setSyncedMessages(messages);
    setThread((current) => syncMessages(current, messages));
  }

  async function handleSubmit() {
    const raw = value.trim();
    setValue('');

    // Slash lines stay local commands; anything else is a message to the model.
    if (raw && !raw.startsWith('/')) {
      void activeChat.sendMessage({ text: raw });
      return;
    }

    await runCommand(raw, parseConsoleCommand(raw));
  }

  const busy = activeChat.status === 'submitted' || activeChat.status === 'streaming';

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
          switch, sidebar) stays reachable while a conversation is open. */}
      <Sheet open={open} onOpenChange={setOpen} modal={false}>
        <SheetContent className="gap-3">
          <SheetHeader className="pr-8">
            <SheetTitle className="flex items-center gap-2">
              Agent console
              <Badge variant="secondary">{thread.length}</Badge>
            </SheetTitle>
            <SheetDescription>Gõ /help để xem các lệnh, hoặc nhắn cho model.</SheetDescription>
          </SheetHeader>
          <Card size="sm" className="flex min-h-0 flex-1 flex-col">
            <CardContent className="flex min-h-0 flex-1 flex-col gap-2">
              <ChatView items={thread} emptyLabel="Chưa có tin nhắn." />
              <Separator />
              <AgentPromptInput
                value={value}
                onValueChange={setValue}
                onSubmit={() => {
                  void handleSubmit();
                }}
                busy={busy}
                error={activeChat.status === 'error'}
              />
            </CardContent>
          </Card>
        </SheetContent>
      </Sheet>
    </>
  );
}
