import { registerOTel } from '@vercel/otel';
import { registerTelemetry } from 'ai';
import { OpenTelemetry } from '@ai-sdk/otel';
import { langfuseSpanAttributes, telemetryEnabled } from './lib/telemetry';

export function register() {
  if (!telemetryEnabled(process.env)) return;
  registerOTel({ serviceName: 'portfolio-web' });
  registerTelemetry(
    new OpenTelemetry({
      enrichSpan: ({ runtimeContext }) => langfuseSpanAttributes(runtimeContext),
    }),
  );
}
