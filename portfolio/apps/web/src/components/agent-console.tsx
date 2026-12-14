'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls } from 'ai';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Button } from '@thaipham-coder/ui/components/button';
import { Card, CardContent } from '@thaipham-coder/ui/components/card';
import { Field } from '@thaipham-coder/ui/components/field';
import { Input } from '@thaipham-coder/ui/components/input';
import { Label } from '@thaipham-coder/ui/components/label';
import { ScrollArea } from '@thaipham-coder/ui/components/scroll-area';
import { Separator } from '@thaipham-coder/ui/components/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@thaipham-coder/ui/components/sheet';
import { cn } from '@thaipham-coder/ui/lib/utils';
import { createActivityLog, planForCommand, type ActivityEvent } from '@/agent/activity';
import { getAgent } from '@/agent/agent';
import { parseConsoleCommand, type ConsoleCommand } from '@/agent/console-parser';
import { highlightAgentTarget } from '@/agent/highlight';
import { toolPartEvent } from '@/agent/model/tool-activity';
import { toConsoleCommand } from '@/agent/model/tools';
import { ActivityTimeline } from '@/components/activity-timeline';

/**
 * The part of the agent bridge the console uses. Tests pass a fake; the real
 * `getAgent()` satisfies it in the browser.
 */
export type AgentLike = {
  snapshot(): unknown;
  query(input: unknown): Promise<unknown>;
  act(input: unknown): Promise<unknown>;
};

/** One part of a model message, as far as the console renders it. */
export type ChatPartLike = {
  type: string;
  state?: string;
  text?: string;
  toolCallId?: string;
  toolName?: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  approval?: { approved?: boolean; reason?: string };
};

/** One model message. */
export type ChatMessageLike = {
  id: string;
  role: 'system' | 'user' | 'assistant';
  parts: readonly ChatPartLike[];
};

/**
 * The slice of `useChat` the console uses. Tests pass a fake; the real hook
 * result satisfies it in the browser. The `addToolOutput` union mirrors what
 * the console reports back: a successful output or an error.
 */
export type ChatLike = {
  messages: readonly ChatMessageLike[];
  sendMessage(message: { text: string }): Promise<void> | void;
  addToolOutput(
    options:
      | { tool: string; toolCallId: string; output: unknown }
      | { tool: string; toolCallId: string; state: 'output-error'; errorText: string },
  ): void | PromiseLike<void>;
  status: string;
};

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

interface ConsoleEntry {
  id: number;
  command: string;
  events: readonly ActivityEvent[];
}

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

/** One model message: text bubbles and a timeline entry per tool part. */
function ChatMessage({ message }: { message: ChatMessageLike }) {
  return (
    <li className="flex flex-col gap-1.5">
      {message.parts.map((part, index) => {
        if (part.type === 'text') {
          return (
            <p
              key={index}
              data-slot="bubble"
              className={cn(
                'w-fit max-w-[85%] rounded-2xl px-3 py-1.5 whitespace-pre-wrap',
                message.role === 'user'
                  ? 'self-end rounded-br-sm bg-primary text-primary-foreground'
                  : 'rounded-bl-sm bg-muted',
              )}
            >
              {part.text}
            </p>
          );
        }

        if (part.type.startsWith('tool-') || part.type === 'dynamic-tool') {
          return <ActivityTimeline key={index} events={[toolPartEvent(part)]} />;
        }

        return null;
      })}
    </li>
  );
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
  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const [value, setValue] = useState('');
  const nextEntryId = useRef(0);
  const addToolOutput = useRef<ChatLike['addToolOutput']>(() => {});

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
   * activity timeline in the log. Resolves with the outcome so tool calls can
   * report it back to the model.
   */
  const runCommand = useCallback(
    async (raw: string, command: ConsoleCommand): Promise<CommandOutcome> => {
      if (command.kind === 'clear') {
        setEntries([]);
        return { status: 'ok', detail: '' };
      }

      const id = nextEntryId.current;
      nextEntryId.current += 1;
      setEntries((current) => [...current, { id, command: raw, events: [] }]);

      const log = createActivityLog();
      const unsubscribe = log.subscribe((events) => {
        setEntries((current) =>
          current.map((entry) => (entry.id === id ? { ...entry, events } : entry)),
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

  const activeChat: ChatLike = chat ?? realChat;

  useEffect(() => {
    addToolOutput.current = (options) => activeChat.addToolOutput(options);
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="gap-3">
          <SheetHeader className="pr-8">
            <SheetTitle className="flex items-center gap-2">
              Agent console
              <Badge variant="secondary">{entries.length}</Badge>
            </SheetTitle>
            <SheetDescription>Gõ /help để xem các lệnh, hoặc nhắn cho model.</SheetDescription>
          </SheetHeader>
          <Card size="sm" className="flex min-h-0 flex-1 flex-col">
            <CardContent className="flex min-h-0 flex-1 flex-col gap-2">
              <ScrollArea className="min-h-0 flex-1">
                <div className="flex flex-col gap-3 p-2 text-xs">
                  {activeChat.messages.length === 0 ? null : (
                    <ol aria-label="Hội thoại model" className="flex flex-col gap-2">
                      {activeChat.messages.map((message) => (
                        <ChatMessage key={message.id} message={message} />
                      ))}
                    </ol>
                  )}
                  <ol aria-label="Log console" className="flex flex-col gap-2">
                    {entries.length === 0 ? (
                      activeChat.messages.length === 0 ? (
                        <li className="text-muted-foreground">Gõ /help để xem các lệnh.</li>
                      ) : null
                    ) : (
                      entries.map((entry) => (
                        <li key={entry.id} className="flex flex-col gap-1">
                          <Badge variant="outline" className="w-fit font-mono">
                            {entry.command}
                          </Badge>
                          <ActivityTimeline events={entry.events} />
                        </li>
                      ))
                    )}
                  </ol>
                </div>
              </ScrollArea>
              <Separator />
              <form
                aria-label="Console lệnh"
                onSubmit={handleSubmit}
                className="flex flex-col gap-1.5"
              >
                <Field aria-label="Console lenh">
                  <Label htmlFor="agent-console-command">Lệnh</Label>
                  <div className="flex gap-2">
                    <Input
                      id="agent-console-command"
                      value={value}
                      onValueChange={setValue}
                      placeholder="/snapshot hoặc câu hỏi"
                      autoComplete="off"
                    />
                    <Button type="submit">Chạy</Button>
                  </div>
                  {busy ? (
                    <p className="text-xs text-muted-foreground">Model đang trả lời...</p>
                  ) : null}
                  {activeChat.status === 'error' ? (
                    <p className="text-xs text-destructive">
                      Model gặp lỗi; gõ lệnh vẫn chạy bình thường.
                    </p>
                  ) : null}
                </Field>
              </form>
            </CardContent>
          </Card>
        </SheetContent>
      </Sheet>
    </>
  );
}
