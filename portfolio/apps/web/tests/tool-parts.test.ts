import { describe, expect, it } from 'vitest';
import { describeToolPart } from '@/agent/model/tool-parts';

describe('describeToolPart', () => {
  it('labels a streaming input as running', () => {
    expect(describeToolPart({ state: 'input-streaming' })).toEqual({
      label: 'Đang chạy ...',
      tone: 'running',
    });
  });

  it('labels an available input as running', () => {
    expect(describeToolPart({ state: 'input-available' })).toEqual({
      label: 'Đang chạy ...',
      tone: 'running',
    });
  });

  it('labels an available output as success', () => {
    expect(describeToolPart({ state: 'output-available' })).toEqual({
      label: 'Hoàn tất',
      tone: 'success',
    });
  });

  it('labels an output error with its error text as detail', () => {
    expect(describeToolPart({ state: 'output-error', errorText: 'Timeout' })).toEqual({
      label: 'Có lỗi xảy ra',
      tone: 'error',
      detail: 'Timeout',
    });
  });

  it('labels a pending approval as muted', () => {
    expect(describeToolPart({ state: 'approval-requested' })).toEqual({
      label: 'Chờ xác nhận',
      tone: 'muted',
    });
  });

  it('labels an approved response as success', () => {
    expect(describeToolPart({ state: 'approval-responded', approval: { approved: true } })).toEqual({
      label: 'Đã xác nhận',
      tone: 'success',
    });
  });

  it('labels a rejected response as error', () => {
    expect(describeToolPart({ state: 'approval-responded', approval: { approved: false } })).toEqual({
      label: 'Đã từ chối',
      tone: 'error',
    });
  });

  it('labels a denied output as error', () => {
    expect(describeToolPart({ state: 'output-denied' })).toEqual({
      label: 'Đã từ chối',
      tone: 'error',
    });
  });

  it('falls back to a muted processing label for missing or unknown states', () => {
    expect(describeToolPart({})).toEqual({ label: 'Đang xử lý', tone: 'muted' });
    expect(describeToolPart({ state: 'some-future-state' })).toEqual({
      label: 'Đang xử lý',
      tone: 'muted',
    });
  });
});
