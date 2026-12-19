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
  approval?: {
    id?: string;
    approved?: boolean;
    requestReason?: string;
    reason?: string;
    isAutomatic?: boolean;
  };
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
  sendMessage(
    message: { text: string },
    options?: { body?: Record<string, unknown> },
  ): Promise<void> | void;
  addToolOutput(
    options:
      | { tool: string; toolCallId: string; output: unknown }
      | { tool: string; toolCallId: string; state: 'output-error'; errorText: string },
  ): void | PromiseLike<void>;
  setMessages(messages: ChatMessageLike[]): void;
  status: string;
  /** Cancels the in-flight reply. Optional so simple fakes stay valid. */
  stop?(): void;
};

/** One turn in the console thread: a model message or a typed command. */
export type ThreadItem =
  | { kind: 'chat'; id: `chat:${string}`; message: ChatMessageLike }
  | {
      kind: 'command';
      id: `cmd:${number}`;
      command: string;
      result?: { detail: string; failed: boolean };
    };
