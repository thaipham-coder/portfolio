import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from 'ai';
import { getModel } from '@/agent/model/provider';
import { agentTools, SYSTEM_PROMPT } from '@/agent/model/tools';

export const maxDuration = 30;

interface AgentChatBody {
  messages?: unknown;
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
  let body: AgentChatBody;

  try {
    body = (await request.json()) as AgentChatBody;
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

  const result = streamText({
    model,
    tools: agentTools,
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(body.messages as UIMessage[]),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
