import { describe, expect, it } from 'vitest';
import { parseConsoleCommand } from '@/agent/console-parser';
import {
  ACTIVITY_LABELS,
  createActivityLog,
  planForCommand,
  type ActivityEvent,
} from '@/agent/activity';

describe('planForCommand', () => {
  it('collects the page then finishes for /snapshot', () => {
    expect(planForCommand(parseConsoleCommand('/snapshot'))).toEqual(['collecting', 'done']);
  });

  it('collects the page then finishes for /query', () => {
    expect(planForCommand(parseConsoleCommand('/query SEO'))).toEqual(['collecting', 'done']);
  });

  it('prepares, renders then finishes for /go blog', () => {
    expect(planForCommand(parseConsoleCommand('/go blog'))).toEqual([
      'preparing',
      'rendering',
      'done',
    ]);
  });

  it.each(['/help', '/clear', '/khong-ton-tai'])('has no stages for %s', (input) => {
    expect(planForCommand(parseConsoleCommand(input))).toEqual([]);
  });
});

describe('ACTIVITY_LABELS', () => {
  it('has the exact Vietnamese labels', () => {
    expect(ACTIVITY_LABELS).toEqual({
      collecting: 'Đang lấy dữ liệu trang...',
      preparing: 'Đang chuẩn bị nội dung',
      rendering: 'Đang dựng giao diện',
      done: 'Hoàn tất',
      error: 'Có lỗi xảy ra',
    });
  });
});

describe('createActivityLog', () => {
  it('records labelled events in order and notifies subscribers', () => {
    const log = createActivityLog();
    const received: (readonly ActivityEvent[])[] = [];
    const unsubscribe = log.subscribe((events) => received.push(events));

    log.push('collecting');
    log.push('rendering', 'Trang chủ');

    expect(log.events()).toEqual([
      { stage: 'collecting', label: 'Đang lấy dữ liệu trang...' },
      { stage: 'rendering', label: 'Đang dựng giao diện', detail: 'Trang chủ' },
    ]);
    expect(received).toHaveLength(2);
    expect(received[0]).toEqual([{ stage: 'collecting', label: 'Đang lấy dữ liệu trang...' }]);
    expect(received[1]).toBe(log.events());

    unsubscribe();
    log.push('done');
    expect(received).toHaveLength(2);
  });
});
