import { createGateway } from 'ai';

/**
 * Model used by the agent chat route, resolved from the server environment.
 *
 * `AGENT_MODEL_PROVIDER` is the model id understood by the AI Gateway (for
 * example `openai/gpt-5-mini`) and `AGENT_API_KEY` is the key that pays for
 * it. The key never leaves the server: this module is only imported by
 * `app/api/agent-chat/route.ts`.
 */
export function getModel() {
  const modelId = process.env.AGENT_MODEL_PROVIDER;
  const apiKey = process.env.AGENT_API_KEY;

  if (!modelId || !apiKey) {
    throw new Error('Agent model chưa được cấu hình');
  }

  return createGateway({ apiKey })(modelId);
}
