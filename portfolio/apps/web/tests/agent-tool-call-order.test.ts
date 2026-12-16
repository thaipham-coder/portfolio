import { describe, expect, it } from 'vitest';
import {
  AUTO_SEND_CAP,
  autoSendCapKey,
  holdsForApprovedToolRun,
  needsAutoSendClosing,
  tallyAutoSend,
  toolCallDisposition,
  type AutoSendTally,
} from '@/components/agent/use-agent-console';
import type { ChatMessageLike } from '@/components/agent/types';

const part = (state: string, approval?: { id?: string; approved?: boolean }) => ({
  type: 'tool-book_submit',
  toolCallId: 'call-1',
  state,
  approval,
});

function message(
  id: string,
  role: ChatMessageLike['role'],
  parts: ChatMessageLike['parts'] = [],
): ChatMessageLike {
  return { id, role, parts };
}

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

describe('tallyAutoSend', () => {
  const start: AutoSendTally = { key: undefined, count: 0 };

  it('cho đúng cap lần auto-send liên tiếp cho một tin user rồi chặn', () => {
    const messages = [message('u1', 'user')];
    let tally = start;
    for (let sent = 0; sent < AUTO_SEND_CAP; sent += 1) {
      const next = tallyAutoSend(tally, messages);
      expect(next.send).toBe(true);
      tally = next.tally;
    }
    expect(tallyAutoSend(tally, messages)).toEqual({ tally, send: false });
  });

  it('tin user mới mở lại bộ đếm', () => {
    const messages = [message('u1', 'user')];
    let tally = start;
    for (let sent = 0; sent <= AUTO_SEND_CAP; sent += 1) {
      tally = tallyAutoSend(tally, messages).tally;
    }
    expect(tallyAutoSend(tally, [message('u2', 'user')]).send).toBe(true);
  });
});

describe('autoSendCapKey', () => {
  it('đếm theo tin user cuối cùng', () => {
    expect(
      autoSendCapKey([
        message('u1', 'user'),
        message('a1', 'assistant'),
        message('u2', 'user'),
        message('a2', 'assistant'),
      ]),
    ).toBe('u2');
  });
});

describe('needsAutoSendClosing', () => {
  it('cần câu chốt khi lượt cuối chỉ có tool, không có text', () => {
    expect(
      needsAutoSendClosing([
        message('u1', 'user', [{ type: 'text', text: 'Kiểm tra giúp mình' }]),
        message('a1', 'assistant', [{ type: 'tool-query', state: 'output-available' }]),
      ]),
    ).toBe(true);
  });

  it('không cần câu chốt khi assistant đã trả lời bằng text', () => {
    expect(
      needsAutoSendClosing([
        message('u1', 'user'),
        message('a1', 'assistant', [{ type: 'text', text: 'Mình đã kiểm tra xong.' }]),
      ]),
    ).toBe(false);
  });
});
