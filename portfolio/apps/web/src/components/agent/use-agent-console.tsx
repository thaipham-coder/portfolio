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
  lastAssistantMessageIsCompleteWithApprovalResponses,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from 'ai';
import { getAgent } from '@/agent/agent';
import { requestConfirmation } from '@/agent/confirm';
import { parseConsoleCommand, type ConsoleCommand } from '@/agent/console-parser';
import { highlightAgentTarget } from '@/agent/highlight';
import { toConsoleCommand } from '@/agent/model/tools';
import { CONFIRM } from '@/agent/primitives/booking-submit-control';
import type { AgentLike, ChatLike, ChatMessageLike, ChatPartLike, ThreadItem } from './types';

/** One tool call the model asked the client to run. */
type ToolCallLike = {
  toolCallId: string;
  toolName: string;
  input: unknown;
};

/** What to do with a model tool call that the client has not run yet. */
export type ToolCallDisposition = 'run' | 'wait' | 'drop';

/**
 * Decides a pending tool call from its part's current state.
 *
 * `onToolCall` fires at `tool-input-available`, before the SDK has turned an
 * approval-gated call into an `approval-requested` part, so running there
 * would let the tool act before the native approval is answered. While the
 * stream is active an approval request may still arrive: wait. Once the part
 * is settled it is either approved (run), denied or already executed (drop),
 * and a call that never got an approval runs when the stream is over.
 */
export function toolCallDisposition(
  part: ChatPartLike | undefined,
  streaming: boolean,
): ToolCallDisposition {
  if (!part) return streaming ? 'wait' : 'run';
  if (
    part.state === 'output-available' ||
    part.state === 'output-error' ||
    part.state === 'output-denied'
  ) {
    return 'drop';
  }
  if (part.approval?.approved === false) return 'drop';
  if (part.state === 'approval-requested') return 'wait';
  if (part.approval?.approved === true) return 'run';
  return streaming ? 'wait' : 'run';
}

/**
 * Whether an approval response must not auto-send the chat yet.
 *
 * An approved client tool has not run at the moment of the approval: the
 * console runs it afterwards and reports the output with `addToolOutput`.
 * Sending now would ask the model about a tool call with no result, so the
 * send waits for that output. A denial is final and is sent right away.
 */
export function holdsForApprovedToolRun(parts: readonly ChatPartLike[]): boolean {
  return parts.some(
    (part) => part.state === 'approval-responded' && part.approval?.approved === true,
  );
}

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
  sessions: readonly AgentSession[];
  activeId: string | null;
  newChat(): void;
  selectChat(id: string): void;
  deleteChat(id: string): void;
  stop(): void;
};

const AgentConsoleContext = createContext<AgentConsoleStore | null>(null);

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

/**
 * Owns the console conversation: thread, prompt and chat bridge.
 */
export function AgentConsoleProvider({
  agent,
  chat,
  children,
}: {
  agent?: AgentLike;
  chat?: ChatLike;
  children: ReactNode;
}) {
  const [focusToken, setFocusToken] = useState(0);
  const [thread, setThread] = useState<ThreadItem[]>([]);
  const [value, setValue] = useState('');
  const [sessions, setSessions] = useState<AgentSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const nextEntryId = useRef(0);
  const addToolOutput = useRef<ChatLike['addToolOutput']>(() => {});
  const setChatMessages = useRef<ChatLike['setMessages']>(() => {});
  const addToolApprovalResponse = useRef<ChatLike['addToolApprovalResponse']>(() => {});
  const approvalHandled = useRef<Set<string>>(new Set());
  // Tool calls the model asked for but that have not been run yet, keyed by
  // toolCallId: a call may have to wait for a native approval first.
  const pendingToolCalls = useRef(new Map<string, ToolCallLike>());
  const [pendingToolCallsVersion, setPendingToolCallsVersion] = useState(0);

  /**
   * Runs one parsed command (typed or from a tool call), recording it in the
   * thread. Resolves with the outcome so tool calls can report it back to the
   * model.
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

      try {
        if (command.kind === 'help') {
          return settle({ status: 'ok', detail: HELP });
        }
        if (command.kind === 'error') {
          return settle({ status: 'error', detail: command.message });
        }

        const active = agent ?? getAgent();
        let result: unknown;
        if (command.kind === 'snapshot') {
          result = active.snapshot();
        } else if (command.kind === 'query') {
          result = await active.query({ text: command.text });
        } else {
          result = await active.act({ steps: command.steps });
        }

        const refused = actRefused(result);
        const detail = format(result);

        if (command.kind === 'act' && !refused) {
          highlightAgentTarget(command.steps[0].ref);
        }

        return settle(refused ? { status: 'error', detail } : { status: 'ok', detail });
      } catch (error) {
        return settle({ status: 'error', detail: formatError(error) });
      }
    },
    [agent, activeId],
  );

  const runCommand = useCallback(
    (raw: string) => runParsedCommand(raw, parseConsoleCommand(raw)),
    [runParsedCommand],
  );

  // The hook is always called; `chat` only replaces its result in tests.
  const realChat = useChat({
    transport: new DefaultChatTransport({ api: '/api/agent-chat' }),
    onToolCall: ({ toolCall }) => {
      // Not run here: an approval request for this call can still arrive in
      // the same stream (see `toolCallDisposition`), so the call is settled by
      // the effect below.
      pendingToolCalls.current.set(toolCall.toolCallId, toolCall);
      setPendingToolCallsVersion((version) => version + 1);
    },
    sendAutomaticallyWhen: ({ messages }) =>
      lastAssistantMessageIsCompleteWithToolCalls({ messages }) ||
      (lastAssistantMessageIsCompleteWithApprovalResponses({ messages }) &&
        !holdsForApprovedToolRun(messages.at(-1)?.parts ?? [])),
  });

  const activeChat: ChatLike = chat ?? {
    // Read the fields one by one instead of spreading the hook result: its
    // `id` getter generates an id with `Math.random()`, which Next refuses to
    // evaluate during the prerender of a client component.
    messages: realChat.messages,
    sendMessage: realChat.sendMessage,
    addToolOutput: realChat.addToolOutput,
    addToolApprovalResponse: realChat.addToolApprovalResponse,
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
    addToolApprovalResponse.current = (options) =>
      activeChat.addToolApprovalResponse(options);
  });

  // Native tool approvals: the model pauses on an `approval-requested` part,
  // the console asks through the same AlertDialog as the policy gate, and the
  // answer goes back with `addToolApprovalResponse`. An id is marked handled
  // before awaiting the dialog, so re-renders never open it twice. Automatic
  // approvals are settled by the SDK and need no person.
  useEffect(() => {
    for (const message of messages) {
      for (const part of message.parts) {
        if (part.state !== 'approval-requested') continue;
        const id = part.approval?.id;
        if (!id || part.approval?.isAutomatic === true) continue;
        if (approvalHandled.current.has(id)) continue;
        approvalHandled.current.add(id);
        void requestConfirmation({
          component: 'booking-submit',
          action: 'submit',
          confirm: CONFIRM,
        }).then((approved) => {
          void addToolApprovalResponse.current({
            id,
            approved,
            reason: approved ? undefined : 'Người dùng từ chối',
          });
        });
      }
    }
  }, [messages]);

  const chatStatus = activeChat.status;

  // Runs a pending tool call exactly once, and only once the native approval
  // for it can no longer arrive: while the stream is active the call waits,
  // an approval-requested part waits for the person's answer, and a denied
  // call is dropped. An approved call runs here, after the approval, so the
  // policy confirm it triggers is the second gate and can still stop it.
  useEffect(() => {
    if (pendingToolCalls.current.size === 0) return;
    const parts = new Map<string, ChatPartLike>();
    for (const message of messages) {
      for (const part of message.parts) {
        if (part.toolCallId) parts.set(part.toolCallId, part);
      }
    }
    const streaming = chatStatus === 'submitted' || chatStatus === 'streaming';
    for (const [toolCallId, toolCall] of [...pendingToolCalls.current]) {
      const disposition = toolCallDisposition(parts.get(toolCallId), streaming);
      if (disposition === 'wait') continue;
      pendingToolCalls.current.delete(toolCallId);
      if (disposition === 'run') {
        void handleToolCall({
          toolCall,
          run: runParsedCommand,
          addToolOutput: addToolOutput.current,
        });
      }
    }
  }, [messages, chatStatus, pendingToolCallsVersion, runParsedCommand]);

  const stop = () => activeChat.stop?.();

  /** Bumps `focusToken` so a mounted prompt input focuses its textarea. */
  const focusPrompt = useCallback(() => setFocusToken((token) => token + 1), []);

  /** Opens a session on the first model message; later messages keep its title. */
  function ensureSession(title: string) {
    const id = crypto.randomUUID();
    setSessions((current) => [{ id, title, messages, thread }, ...current]);
    setActiveId(id);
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
      if (!activeId) ensureSession(raw.slice(0, 42));
      void activeChat.sendMessage({ text: raw });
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
