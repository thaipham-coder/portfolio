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
 * What a tool reports back to the model: a human-readable summary plus any
 * structured data the command produced.
 */
export type ToolOutput = { summary: string } & Record<string, unknown>;

/**
 * The person's answer to a booking review card: `true` for "Đồng ý",
 * `false` for "Chỉnh sửa".
 */
export type BookingDecision = (confirmed: boolean) => void;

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
  addToolApprovalResponse(options: {
    id: string;
    approved: boolean;
    reason?: string;
  }): void | PromiseLike<void>;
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
