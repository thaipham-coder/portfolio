/**
 * Telemetry chỉ bật khi có endpoint OTLP: bỏ env là tắt, không cần deploy code.
 */
export function telemetryEnabled(env: Record<string, string | undefined>): boolean {
  return typeof env.OTEL_EXPORTER_OTLP_ENDPOINT === 'string' && env.OTEL_EXPORTER_OTLP_ENDPOINT.length > 0;
}

/**
 * Maps the telemetry-filtered runtime context to Langfuse session attributes
 * so every span of one conversation shares its session id.
 */
export function langfuseSpanAttributes(runtimeContext: unknown): Record<string, string> {
  if (runtimeContext === null || typeof runtimeContext !== 'object') return {};
  const chatId = (runtimeContext as { chatId?: unknown }).chatId;
  if (typeof chatId !== 'string' || chatId.length === 0) return {};
  return { 'langfuse.session.id': chatId };
}
