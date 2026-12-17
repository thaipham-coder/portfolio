'use client';

import { type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Bubble, BubbleContent } from '@thaipham-coder/ui/components/bubble';
import { Button } from '@thaipham-coder/ui/components/button';
import { Empty, EmptyHeader, EmptyTitle } from '@thaipham-coder/ui/components/empty';
import { Message, MessageContent } from '@thaipham-coder/ui/components/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@thaipham-coder/ui/components/message-scroller';
import { MESSAGE_ANIMATIONS } from '@/lib/message-animations';
import { formatActivity, trackActivity } from './activity-summary';
import { followUpsFor } from './follow-ups';
import { Mark, type MarkState } from './mark';
import { Markdown } from './markdown';
import { ReasoningLine } from './reasoning-line';
import { ToolLine } from './tool-line';
import { ToolWidget, widgetForOutput } from './tool-widget';
import type { ChatMessageLike, ChatPartLike, ThreadItem } from './types';
import { useThinkingPace } from './use-thinking-pace';

const MotionMessageScrollerItem = motion.create(MessageScrollerItem);

/** Whether a part is still arriving, so its row can stay open while it does. */
function isStreaming(part: ChatPartLike): boolean {
  return part.state === 'streaming' || part.state === 'input-streaming';
}

const RUNNING_TOOL_STATES = new Set(['input-streaming', 'input-available']);

/** Tool parts that still need a result before the turn can be called done. */
const PENDING_TOOL_STATES = new Set([
  'input-streaming',
  'input-available',
  'approval-requested',
  'approval-responded',
]);

/**
 * A message is done only when no part is still arriving or waiting on a tool.
 * The AI SDK streams a tool call and its final answer into one message, so
 * checking individual parts (not the whole chat) is what keeps cards and
 * follow-ups off the screen until the answer they belong to has finished.
 */
function isSettled(message: ChatMessageLike): boolean {
  return !message.parts.some((part) => {
    if (part.type === 'text' || part.type === 'reasoning') return part.state === 'streaming';
    if (part.type.startsWith('tool-')) return PENDING_TOOL_STATES.has(part.state ?? '');
    return false;
  });
}

/** Label + mascot state for the in-thread status row; null when idle. */
function statusFor(
  items: readonly ThreadItem[],
  busy: boolean,
): { label: string; state: MarkState } | null {
  if (!busy) return null;
  let hasRunningTool = false;
  let hasStreamingText = false;
  for (const item of items) {
    if (item.kind !== 'chat') continue;
    for (const part of item.message.parts) {
      if (part.type.startsWith('tool-') && part.state && RUNNING_TOOL_STATES.has(part.state)) {
        hasRunningTool = true;
      }
      if (part.type === 'text' && part.state === 'streaming' && part.text) {
        hasStreamingText = true;
      }
    }
  }
  if (hasRunningTool) return { label: 'Đang chạy…', state: 'thinking' };
  if (hasStreamingText) return { label: 'Đang viết…', state: 'writing' };
  return { label: 'Đang suy nghĩ…', state: 'thinking' };
}

/**
 * The first streamed words wait for a short thinking beat, so the answer does
 * not pop in mid-word. Reduced motion skips the beat; content is never changed.
 */
function PacedText({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const ready = useThinkingPace(!reduceMotion);

  if (!ready) return <span className="text-muted-foreground">Đang suy nghĩ…</span>;
  return <>{children}</>;
}

/** A model message: plain text for the person, markdown and step rows for the assistant. */
function ChatTurn({
  message,
  lastAssistant,
  busy,
  onFollowUp,
  onOpenBooking,
}: {
  message: ChatMessageLike;
  lastAssistant: boolean;
  busy: boolean;
  onFollowUp?: (text: string) => void;
  onOpenBooking?: () => void;
}) {
  const isUser = message.role === 'user';
  const firstTextIndex = message.parts.findIndex((part) => part.type === 'text' && part.text);
  // Cards and chips are the tail of a finished answer, not live progress. Wait
  // for every part to settle so neither appears while the tool runs or the
  // text is still streaming in.
  const settled = !isUser && isSettled(message);
  const toolCount = message.parts.filter((part) => part.type.startsWith('tool-')).length;
  const { durationMs } = trackActivity(message.id, settled, busy);
  // Only the newest assistant turn offers follow-ups, derived from the tools
  // it ran; the chips send a fresh message into the same thread.
  const followUps =
    lastAssistant && settled && !busy && onFollowUp
      ? followUpsFor(
          message.parts.flatMap((part) =>
            part.type.startsWith('tool-') ? [part.type.slice('tool-'.length)] : [],
          ),
        )
      : [];
  // One card per answer: the last tool that returned something renderable.
  const widgetPart = settled
    ? [...message.parts]
        .reverse()
        .find(
          (part) =>
            part.type.startsWith('tool-') &&
            part.state === 'output-available' &&
            widgetForOutput(part.output) !== undefined,
        )
    : undefined;

  return (
    <Message align={isUser ? 'end' : 'start'}>
      <MessageContent>
        {message.parts.map((part, index) => {
          if (part.type === 'text') {
            if (!part.text) return null;
            if (isUser) {
              return (
                <Bubble key={index} align="end">
                  <BubbleContent>{part.text}</BubbleContent>
                </Bubble>
              );
            }
            if (index === firstTextIndex && part.state === 'streaming') {
              return (
                <PacedText key={index}>
                  <Markdown>{part.text}</Markdown>
                </PacedText>
              );
            }
            return <Markdown key={index}>{part.text}</Markdown>;
          }
          if (isUser) return null;
          if (part.type === 'reasoning') {
            return <ReasoningLine key={index} part={part} streaming={isStreaming(part)} />;
          }
          if (part.type.startsWith('tool-')) {
            return <ToolLine key={index} part={part} />;
          }
          return null;
        })}
        {settled && !busy ? (
          <p className="text-xs text-muted-foreground">
            {formatActivity(durationMs, toolCount)}
          </p>
        ) : null}
        {widgetPart ? (
          <ToolWidget output={widgetPart.output} onOpenBooking={onOpenBooking} />
        ) : null}
        {followUps.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {followUps.map((text) => (
              <Button
                key={text}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onFollowUp?.(text)}
              >
                {text}
              </Button>
            ))}
          </div>
        ) : null}
      </MessageContent>
    </Message>
  );
}

/** A typed command and its result. */
function CommandTurn({ item }: { item: Extract<ThreadItem, { kind: 'command' }> }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Badge variant="outline" className="w-fit font-mono">
        {item.command}
      </Badge>
      {item.result ? (
        <p
          className={
            item.result.failed
              ? 'whitespace-pre-wrap text-destructive'
              : 'whitespace-pre-wrap text-muted-foreground'
          }
        >
          {item.result.detail}
        </p>
      ) : null}
    </div>
  );
}

/** One turn of the thread, animated in unless the person prefers less motion. */
function ThreadTurn({
  item,
  lastAssistant,
  busy,
  onFollowUp,
  onOpenBooking,
}: {
  item: ThreadItem;
  lastAssistant: boolean;
  busy: boolean;
  onFollowUp?: (text: string) => void;
  onOpenBooking?: () => void;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <MotionMessageScrollerItem
      messageId={item.id}
      scrollAnchor={item.kind === 'command' || item.message.role === 'user'}
      variants={MESSAGE_ANIMATIONS['slide-up'].variants}
      initial={reduceMotion ? false : 'initial'}
      animate="animate"
    >
      {item.kind === 'command' ? (
        <CommandTurn item={item} />
      ) : (
        <ChatTurn
          message={item.message}
          lastAssistant={lastAssistant}
          busy={busy}
          onFollowUp={onFollowUp}
          onOpenBooking={onOpenBooking}
        />
      )}
    </MotionMessageScrollerItem>
  );
}

/** Index of the newest assistant message, or -1; only it offers follow-ups. */
function lastAssistantIndex(items: readonly ThreadItem[]): number {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index];
    if (item.kind === 'chat' && item.message.role === 'assistant') return index;
  }
  return -1;
}

/** The console thread: model messages and typed commands, oldest first. */
export function ChatView({
  items,
  emptyLabel,
  onFollowUp,
  onOpenBooking,
  busy = false,
}: {
  items: readonly ThreadItem[];
  emptyLabel: string;
  onFollowUp?: (text: string) => void;
  onOpenBooking?: () => void;
  busy?: boolean;
}) {
  const newestAssistant = lastAssistantIndex(items);
  const status = statusFor(items, busy);

  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller>
        <MessageScrollerViewport aria-label="Hội thoại">
          <MessageScrollerContent className="mx-auto w-full max-w-2xl gap-3 p-2 text-xs">
            {items.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>{emptyLabel}</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              items.map((item, index) => (
                <ThreadTurn
                  key={item.id}
                  item={item}
                  lastAssistant={index === newestAssistant}
                  busy={busy}
                  onFollowUp={onFollowUp}
                  onOpenBooking={onOpenBooking}
                />
              ))
            )}
            {status ? (
              <Message align="start">
                <MessageContent>
                  <div role="status" className="flex items-center gap-2 text-muted-foreground">
                    <Mark state={status.state} className="size-5" />
                    <span>{status.label}</span>
                  </div>
                </MessageContent>
              </Message>
            ) : null}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton direction="end" aria-label="Cuộn xuống dưới cùng" />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
