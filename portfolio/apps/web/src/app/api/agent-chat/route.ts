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

  const result = streamText({
    model,
    tools: agentTools,
    system: buildSystemPrompt(),
    messages,
    abortSignal: request.signal,
    toolApproval: {
      book_submit: { type: 'user-approval', reason: 'Gửi đặt lịch cần xác nhận' },
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
