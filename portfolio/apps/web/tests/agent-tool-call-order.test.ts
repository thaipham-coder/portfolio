import { describe, expect, it } from 'vitest';
import {
  holdsForApprovedToolRun,
  toolCallDisposition,
} from '@/components/agent/use-agent-console';

const part = (state: string, approval?: { id?: string; approved?: boolean }) => ({
  type: 'tool-book_submit',
  toolCallId: 'call-1',
  state,
  approval,
});

describe('toolCallDisposition', () => {
  it('chờ khi stream còn chạy: approval cho call này có thể tới sau', () => {
    expect(toolCallDisposition(part('input-available'), true)).toBe('wait');
  });

  it('chạy call không có approval khi stream đã kết thúc', () => {
    expect(toolCallDisposition(part('input-available'), false)).toBe('run');
  });

  it('chờ câu trả lời khi approval đang được hỏi', () => {
    expect(toolCallDisposition(part('approval-requested', { id: 'a1' }), false)).toBe('wait');
  });

  it('chạy call đã được duyệt', () => {
    expect(
      toolCallDisposition(part('approval-responded', { id: 'a1', approved: true }), false),
    ).toBe('run');
  });

  it('bỏ call bị từ chối', () => {
    expect(
      toolCallDisposition(part('approval-responded', { id: 'a1', approved: false }), false),
    ).toBe('drop');
  });

  it('bỏ call đã có output: không chạy hai lần', () => {
    expect(
      toolCallDisposition(part('output-available', { id: 'a1', approved: true }), false),
    ).toBe('drop');
    expect(toolCallDisposition(part('output-error'), false)).toBe('drop');
    expect(toolCallDisposition(part('output-denied', { id: 'a1', approved: false }), false)).toBe(
      'drop',
    );
  });

  it('part chưa có trong messages: chờ nếu stream còn chạy, chạy nếu đã xong', () => {
    expect(toolCallDisposition(undefined, true)).toBe('wait');
    expect(toolCallDisposition(undefined, false)).toBe('run');
  });
});

describe('holdsForApprovedToolRun', () => {
  it('giữ việc gửi lại khi approval đã duyệt nhưng tool chưa có output', () => {
    expect(holdsForApprovedToolRun([part('approval-responded', { id: 'a1', approved: true })])).toBe(
      true,
    );
  });

  it('không giữ khi approval bị từ chối: gửi ngay cho model', () => {
    expect(
      holdsForApprovedToolRun([part('approval-responded', { id: 'a1', approved: false })]),
    ).toBe(false);
  });

  it('không giữ khi tool đã có output', () => {
    expect(holdsForApprovedToolRun([part('output-available', { id: 'a1', approved: true })])).toBe(
      false,
    );
  });
});
