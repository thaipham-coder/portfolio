'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useChat } from '@ai-sdk/react';
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from 'ai';
import type { Post } from '@thaipham-coder/blog';
import { parseConsoleCommand, type ConsoleCommand } from '@/agent/console-parser';
import { fetchSlots, runReadTool } from '@/agent/model/read-tools';
import type { Profile } from '@/data/profile';
import type { ChatLike, ChatMessageLike, ChatRequestOptionsLike, ThreadItem } from './types';

/** One tool call the model asked the client to run. */
type ToolCallLike = {
  toolCallId: string;
  toolName: string;
  input: unknown;
};

/** Result of running one console command, for callers that need it. */
export type CommandOutcome =
  | { status: 'ok'; detail: string }
  | { status: 'error'; detail: string };

/**
 * One in-memory conversation: a title plus a snapshot of everything the
 * console shows for it — model messages and the typed-command log.
 */
export type AgentSession = {
  id: string;
  title: string;
  messages: readonly ChatMessageLike[];
  thread: ThreadItem[];
};

/**
 * Everything the console surface reads and does. One provider owns it, so
 * switching modes (unmounting and remounting the console) never resets it.
 */
export type AgentConsoleStore = {
  thread: ThreadItem[];
  value: string;
  setValue(v: string): void;
  focusPrompt(): void;
  focusToken: number;
  busy: boolean;
  error: boolean;
  submit(text?: string): Promise<void>;
  runCommand(raw: string): Promise<CommandOutcome>;
  onOpenBooking: () => void;
  sessions: readonly AgentSession[];
  activeId: string | null;
  newChat(): void;
  selectChat(id: string): void;
  deleteChat(id: string): void;
  stop(): void;
};

const AgentConsoleContext = createContext<AgentConsoleStore | null>(null);

const HELP = ['/help — danh sách lệnh', '/clear — xóa log'].join('\n');

/**
 * Runs one read tool for a model tool call and reports the structured output
 * back to the chat. The same object is the model's fact source and the card's
 * props. `addToolOutput` is fire-and-forget, as the AI SDK expects.
 */
async function handleReadToolCall({
  toolCall,
  profile,
  posts,
  addToolOutput,
  requestOptions,
}: {
  toolCall: ToolCallLike;
  profile: Profile;
  posts: Post[];
  addToolOutput: ChatLike['addToolOutput'];
  /** Forwarded to the AI SDK's automatic follow-up request. */
  requestOptions?: ChatRequestOptionsLike;
}): Promise<void> {
  let output: Awaited<ReturnType<typeof runReadTool>>;

  try {
    output = await runReadTool(toolCall.toolName, toolCall.input, {
      profile,
      posts,
      fetchSlots,
    });
  } catch (error) {
    addToolOutput({
      tool: toolCall.toolName,
      toolCallId: toolCall.toolCallId,
      state: 'output-error',
      errorText: error instanceof Error ? error.message : String(error),
      ...(requestOptions ? { options: requestOptions } : {}),
    });
    return;
  }

  if (output.kind === 'error') {
    addToolOutput({
      tool: toolCall.toolName,
      toolCallId: toolCall.toolCallId,
      state: 'output-error',
      errorText: output.message,
      ...(requestOptions ? { options: requestOptions } : {}),
    });
    return;
  }

  addToolOutput({
    tool: toolCall.toolName,
    toolCallId: toolCall.toolCallId,
    output,
    ...(requestOptions ? { options: requestOptions } : {}),
  });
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

/** Automatic follow-ups one user message may trigger in a row. */
export const AUTO_SEND_CAP = 3;

/** Shown when the cap stops the tool loop and the last turn said nothing. */
export const AUTO_SEND_CLOSING =
  'Mình dừng ở đây để tránh lặp thao tác. Bạn muốn tiếp tục không?';

/** One run of automatic sends, counted per user message. */
export type AutoSendTally = { key: string | undefined; count: number };

/** The user message an automatic follow-up belongs to; a fresh prompt starts a fresh run. */
export function autoSendCapKey(messages: readonly ChatMessageLike[]): string | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === 'user') return messages[index].id;
  }
  return undefined;
}

/**
 * Counts one automatic follow-up against the cap of its user message and
 * decides whether it may be sent. Pure: the caller stores the next tally.
 */
export function tallyAutoSend(
  tally: AutoSendTally,
  messages: readonly ChatMessageLike[],
  cap: number = AUTO_SEND_CAP,
): { tally: AutoSendTally; send: boolean } {
  const key = autoSendCapKey(messages);
  if (key === undefined) return { tally, send: true };
  const count = key === tally.key ? tally.count : 0;
  if (count >= cap) return { tally: { key, count }, send: false };
  return { tally: { key, count: count + 1 }, send: true };
}

/**
 * Whether a capped turn ended without assistant text, so the console appends
 * its closing note instead of leaving the person with a silent stop.
 */
export function needsAutoSendClosing(messages: readonly ChatMessageLike[]): boolean {
  const last = messages[messages.length - 1];
  if (!last || last.role !== 'assistant') return true;
  return !last.parts.some((part) => part.type === 'text' && (part.text ?? '').trim() !== '');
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

/**
 * Owns the console conversation: thread, prompt and chat bridge.
 */
export function AgentConsoleProvider({
  chat,
  profile,
  posts,
  onOpenBooking,
  children,
}: {
  chat?: ChatLike;
  profile: Profile;
  posts: Post[];
  onOpenBooking: () => void;
  children: ReactNode;
}) {
  const [focusToken, setFocusToken] = useState(0);
  const [thread, setThread] = useState<ThreadItem[]>([]);
  const [value, setValue] = useState('');
  const [sessions, setSessions] = useState<AgentSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const nextEntryId = useRef(0);
  const addToolOutput = useRef<ChatLike['addToolOutput']>(() => {});
  // Consecutive automatic follow-ups, counted per user message, and the user
  // message whose capped turn already got the closing note.
  const autoSendTally = useRef<AutoSendTally>({ key: undefined, count: 0 });
  const autoSendClosingFor = useRef<string | undefined>(undefined);
  const setChatMessages = useRef<ChatLike['setMessages']>(() => {});

  /**
   * Runs one parsed command (typed or from a tool call), recording it in the
   * thread. Resolves with the outcome so callers can report it back.
   */
  const runParsedCommand = useCallback(
    async (raw: string, command: ConsoleCommand): Promise<CommandOutcome> => {
      if (command.kind === 'clear') {
        setThread([]);
        setChatMessages.current([]);
        // The session itself (and its title) survives; its contents go.
        setSessions((current) =>
          current.map((session) =>
            session.id === activeId ? { ...session, messages: [], thread: [] } : session,
          ),
        );
        return { status: 'ok', detail: '' };
      }

      const id = nextEntryId.current;
      nextEntryId.current += 1;
      const itemId = `cmd:${id}` as const;
      setThread((current) => [...current, { kind: 'command', id: itemId, command: raw }]);

      /** Attaches the outcome to the command turn, then returns it unchanged. */
      const settle = (outcome: CommandOutcome): CommandOutcome => {
        setThread((current) =>
          current.map((item) =>
            item.kind === 'command' && item.id === itemId
              ? { ...item, result: { detail: outcome.detail, failed: outcome.status === 'error' } }
              : item,
          ),
        );
        return outcome;
      };

      if (command.kind === 'help') return settle({ status: 'ok', detail: HELP });
      return settle({ status: 'error', detail: command.message });
    },
    [activeId],
  );

  const runCommand = useCallback(
    (raw: string) => runParsedCommand(raw, parseConsoleCommand(raw)),
    [runParsedCommand],
  );

  // The hook is always called; `chat` only replaces its result in tests.
  const realChat = useChat({
    transport: new DefaultChatTransport({ api: '/api/agent-chat' }),
    onToolCall: ({ toolCall }) => {
      void handleReadToolCall({
        toolCall,
        profile,
        posts,
        addToolOutput: addToolOutput.current,
        requestOptions: activeId ? { body: { chatId: activeId } } : undefined,
      });
    },
    sendAutomaticallyWhen: ({ messages }) => {
      if (!lastAssistantMessageIsCompleteWithToolCalls({ messages })) return false;

      const { tally, send } = tallyAutoSend(autoSendTally.current, messages);
      autoSendTally.current = tally;
      if (send) return true;

      // The cap stopped a turn that produced no assistant text: ask the
      // person once, so the loop ends with a question instead of silence.
      if (
        tally.key !== undefined &&
        autoSendClosingFor.current !== tally.key &&
        needsAutoSendClosing(messages)
      ) {
        autoSendClosingFor.current = tally.key;
        setChatMessages.current([
          ...messages,
          {
            id: `auto-send-cap:${tally.key}`,
            role: 'assistant',
            parts: [{ type: 'text', text: AUTO_SEND_CLOSING }],
          },
        ]);
      }
      return false;
    },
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
    // only ever resets or restores whole snapshots.
    setMessages: (nextMessages) => realChat.setMessages(nextMessages as UIMessage[]),
    stop: realChat.stop,
  };
  const messages = activeChat.messages;

  useEffect(() => {
    addToolOutput.current = (options) => activeChat.addToolOutput(options);
    setChatMessages.current = (nextMessages) => activeChat.setMessages(nextMessages);
  });

  const stop = () => activeChat.stop?.();

  /** Bumps `focusToken` so a mounted prompt input focuses its textarea. */
  const focusPrompt = useCallback(() => setFocusToken((token) => token + 1), []);

  /** Opens a session on the first model message; later messages keep its title. */
  function ensureSession(title: string): string {
    const id = crypto.randomUUID();
    setSessions((current) => [{ id, title, messages, thread }, ...current]);
    setActiveId(id);
    return id;
  }

  function newChat() {
    stop();
    setActiveId(null);
    activeChat.setMessages([]);
    setThread([]);
  }

  function selectChat(id: string) {
    stop();
    const session = sessions.find((candidate) => candidate.id === id);
    if (!session) return;
    setActiveId(id);
    activeChat.setMessages([...session.messages]);
    setThread(session.thread);
  }

  function deleteChat(id: string) {
    if (id === activeId) {
      stop();
      setActiveId(null);
      activeChat.setMessages([]);
      setThread([]);
    }
    setSessions((current) => current.filter((session) => session.id !== id));
  }

  // Model messages join the same thread as typed commands, in arrival order;
  // a streamed message keeps updating under its id, and the active session
  // keeps a snapshot of the whole visible thread (messages and command log).
  // Adjusting state during render (guarded by the previous value) is the
  // documented alternative to an effect that only mirrors props into state.
  const [syncedMessages, setSyncedMessages] = useState<readonly ChatMessageLike[] | undefined>();
  const [syncedThread, setSyncedThread] = useState<ThreadItem[] | undefined>();
  if (!sameMessages(messages, syncedMessages)) {
    setSyncedMessages(messages);
    setThread((current) => syncMessages(current, messages));
    if (activeId) {
      setSessions((current) =>
        current.map((session) =>
          session.id === activeId && !sameMessages(messages, session.messages)
            ? { ...session, messages }
            : session,
        ),
      );
    }
  }
  if (thread !== syncedThread) {
    setSyncedThread(thread);
    if (activeId) {
      setSessions((current) =>
        current.map((session) =>
          session.id === activeId && session.thread !== thread
            ? { ...session, thread }
            : session,
        ),
      );
    }
  }

  async function submit(text?: string) {
    const raw = (text ?? value).trim();
    setValue('');

    // Slash lines stay local commands; anything else is a message to the model.
    if (raw && !raw.startsWith('/')) {
      const chatId = activeId ?? ensureSession(raw.slice(0, 42));
      void activeChat.sendMessage({ text: raw }, { body: { chatId } });
      return;
    }

    await runParsedCommand(raw, parseConsoleCommand(raw));
  }

  const busy = activeChat.status === 'submitted' || activeChat.status === 'streaming';

  const store: AgentConsoleStore = {
    thread,
    value,
    setValue,
    focusPrompt,
    focusToken,
    busy,
    error: activeChat.status === 'error',
    submit,
    runCommand,
    onOpenBooking,
    sessions,
    activeId,
    newChat,
    selectChat,
    deleteChat,
    stop,
  };

  return <AgentConsoleContext.Provider value={store}>{children}</AgentConsoleContext.Provider>;
}

export function useAgentConsole(): AgentConsoleStore {
  const store = useContext(AgentConsoleContext);
  if (!store) throw new Error('useAgentConsole phải nằm trong AgentConsoleProvider');
  return store;
}
