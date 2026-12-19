import { describe, expect, it } from 'vitest';
import { langfuseSpanAttributes, telemetryEnabled } from '@/lib/telemetry';

describe('telemetryEnabled', () => {
  it('tắt khi thiếu endpoint OTLP', () => {
    expect(telemetryEnabled({})).toBe(false);
    expect(telemetryEnabled({ OTEL_EXPORTER_OTLP_ENDPOINT: '' })).toBe(false);
  });

  it('bật khi có endpoint OTLP', () => {
    expect(
      telemetryEnabled({ OTEL_EXPORTER_OTLP_ENDPOINT: 'https://cloud.langfuse.com/api/public/otel' }),
    ).toBe(true);
  });
});

describe('langfuseSpanAttributes', () => {
  it('map chatId sang langfuse.session.id', () => {
    expect(langfuseSpanAttributes({ chatId: 'abc' })).toEqual({ 'langfuse.session.id': 'abc' });
  });

  it('bỏ qua runtime context không hợp lệ', () => {
    expect(langfuseSpanAttributes(undefined)).toEqual({});
    expect(langfuseSpanAttributes('x')).toEqual({});
    expect(langfuseSpanAttributes({ chatId: 42 })).toEqual({});
    expect(langfuseSpanAttributes({ chatId: '' })).toEqual({});
  });
});
