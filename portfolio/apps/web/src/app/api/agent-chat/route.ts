import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type ModelMessage,
  type UIMessage,
} from 'ai';
import { getModel } from '@/agent/model/provider';
import { buildSystemPrompt } from '@/agent/model/system-prompt';
import { agentTools } from '@/agent/model/tools';

export const maxDuration = 60;

interface AgentChatBody {
  messages?: unknown;
  chatId?: unknown;
}

/**
 * Same-origin guard: browsers send `Origin`, non-browser clients usually do
 * not. An absent header is allowed; a present one must match this request's
 * origin.
 */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null) return true;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

const ORPHAN_TOOL_CALL_TEXT = 'Đã bỏ qua thao tác không có kết quả.';

/** Chat id do client gửi (dùng làm Langfuse session); rác thì bỏ qua. */
const MAX_CHAT_ID_LENGTH = 128;

function readChatId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (value.length === 0 || value.length > MAX_CHAT_ID_LENGTH) return undefined;
  return value;
}

/**
 * Stale history (an old session, an aborted run) can carry a tool call with no
 * matching result. The model rejects such a prompt with
 * `AI_MissingToolResultsError`, so drop the orphaned call instead of
 * forwarding it. An assistant message left with no parts gets a short text
 * part so the history stays well-formed.
 */
function sanitizeMessages(messages: ModelMessage[]): ModelMessage[] {
  const toolResultIds = new Set<string>();

  for (const message of messages) {
    if (typeof message.content === 'string') continue;
    for (const part of message.content) {
      if (part.type === 'tool-result') toolResultIds.add(part.toolCallId);
    }
  }

  return messages.map((message) => {
    if (message.role !== 'assistant' || typeof message.content === 'string') return message;

    const content = message.content.filter(
      (part) => part.type !== 'tool-call' || toolResultIds.has(part.toolCallId),
    );
    if (content.length === message.content.length) return message;

    return {
      ...message,
      content: content.length > 0 ? content : [{ type: 'text', text: ORPHAN_TOOL_CALL_TEXT }],
    };
  });
}

/**
 * Provider failures become short Vietnamese messages: a quota error (429)
 * reads as a spent free allowance, anything else as a temporary outage.
 */
function friendlyErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes('429') || message.includes('free-models-per-day')) {
    return 'Đã hết lượt gọi miễn phí, thử lại sau.';
  }

  return 'Agent tạm thời không phản hồi, thử lại sau.';
}

/**
 * `POST /api/agent-chat` -> UI message stream.
 *
 * Server half of the agent bridge: it keeps the model key on the server and
 * streams tool calls back to the console. The tools have no `execute`, so the
 * client runs them through `onToolCall` and reports the output with
 * `addToolOutput`.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: 'Origin không hợp lệ' }, { status: 403 });
  }

  let body: AgentChatBody;

  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return Response.json({ error: 'Body phải là JSON object' }, { status: 400 });
    }
    body = parsed as AgentChatBody;
  } catch {
    return Response.json({ error: 'Body phải là JSON hợp lệ' }, { status: 400 });
  }

  if (!Array.isArray(body.messages)) {
    return Response.json({ error: 'Thiếu messages' }, { status: 400 });
  }

  let model: ReturnType<typeof getModel>;

  try {
    model = getModel();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Agent model chưa được cấu hình';
    return Response.json({ error: message }, { status: 503 });
  }

  let messages: ModelMessage[];

  try {
    messages = await convertToModelMessages(body.messages as UIMessage[]);
  } catch {
    return Response.json({ error: 'Messages không hợp lệ' }, { status: 400 });
  }

  const chatId = readChatId(body.chatId);

  const result = streamText({
    model,
    tools: agentTools,
    system: buildSystemPrompt(),
    messages: sanitizeMessages(messages),
    abortSignal: request.signal,
    runtimeContext: chatId ? { chatId } : undefined,
    telemetry: {
      functionId: 'agent-chat',
      ...(chatId ? { includeRuntimeContext: { chatId: true } } : {}),
    },
    onError: ({ error }) => {
      // The SDK ignores this return value; the UI stream's onError below is
      // what the client displays. Log here so the server keeps the cause.
      console.error('[agent-chat] stream error:', error);
    },
  });

  return createUIMessageStreamResponse({
    // `streamText` reports the error server-side, but the UI stream decides
    // the text the client shows; map it there too so the person never sees
    // the raw `An error occurred.` fallback.
    stream: toUIMessageStream({ stream: result.stream, onError: friendlyErrorMessage }),
  });
}
