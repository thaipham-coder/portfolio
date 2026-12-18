import { expect, it } from 'vitest';
import {
  AUTO_SEND_CAP,
  needsAutoSendClosing,
  tallyAutoSend,
  type AutoSendTally,
} from '@/components/agent/use-agent-console';
import type { ChatMessageLike } from '@/components/agent/types';

const user = (id: string): ChatMessageLike => ({ id, role: 'user', parts: [{ type: 'text', text: 'hỏi' }] });
const assistant = (id: string, text: string): ChatMessageLike => ({
  id,
  role: 'assistant',
  parts: text ? [{ type: 'text', text }] : [],
});

function runToCap(messages: readonly ChatMessageLike[]): AutoSendTally {
  let tally: AutoSendTally = { key: undefined, count: 0 };
  for (let i = 0; i < AUTO_SEND_CAP; i += 1) {
    const result = tallyAutoSend(tally, messages);
    expect(result.send).toBe(true);
    tally = result.tally;
  }
  return tally;
}

it('cap chặn sau AUTO_SEND_CAP lần gửi tự động cho cùng tin nhắn người dùng', () => {
  const messages = [user('u1')];
  const tally = runToCap(messages);
  expect(tallyAutoSend(tally, messages).send).toBe(false);
});

it('tin nhắn người dùng mới mở lại lượt đếm', () => {
  const first = [user('u1')];
  const tally = runToCap(first);
  expect(tallyAutoSend(tally, [...first, user('u2')]).send).toBe(true);
});

it('không có tin nhắn người dùng thì không đếm', () => {
  expect(tallyAutoSend({ key: undefined, count: 0 }, []).send).toBe(true);
});

it('cần câu chốt khi lượt cuối của trợ lý không có chữ', () => {
  expect(needsAutoSendClosing([])).toBe(true);
  expect(needsAutoSendClosing([user('u1')])).toBe(true);
  expect(needsAutoSendClosing([user('u1'), assistant('a1', '')])).toBe(true);
  expect(needsAutoSendClosing([user('u1'), assistant('a1', 'Đây là câu trả lời.')])).toBe(false);
});
