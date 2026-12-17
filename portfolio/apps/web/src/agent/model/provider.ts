import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

/**
 * Model used by the agent chat route, resolved from the server environment.
 *
 * `AGENT_MODEL_PROVIDER` is the model id served by Sandbase's OpenAI-compatible
 * API (`https://api.sandbase.ai/v1`) and `SANDBASE_API_KEY` pays for it. The key
 * never leaves the server: this module is only imported by
 * `app/api/agent-chat/route.ts`.
 */
export function getModel() {
  const modelId = process.env.AGENT_MODEL_PROVIDER;
  const apiKey = process.env.SANDBASE_API_KEY;

  if (!modelId || !apiKey) {
    throw new Error('Agent model chưa được cấu hình');
  }

  return createOpenAICompatible({
    name: 'sandbase',
    baseURL: 'https://api.sandbase.ai/v1',
    apiKey,
  }).chatModel(modelId);
}
