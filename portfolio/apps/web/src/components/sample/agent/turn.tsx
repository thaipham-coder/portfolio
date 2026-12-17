'use client';

import { useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Copy, CornerDownRight, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Bubble, BubbleContent } from '@thaipham-coder/ui/components/bubble';
import { Button } from '@thaipham-coder/ui/components/button';
import { Message, MessageContent } from '@thaipham-coder/ui/components/message';
import { MessageScrollerItem } from '@thaipham-coder/ui/components/message-scroller';
import { formatActivity, trackActivity } from '@/components/agent/activity-summary';
import { followUpsFor } from '@/components/agent/follow-ups';
import { Mark, type MarkState } from '@/components/agent/mark';
import { Markdown } from '@/components/agent/markdown';
import { ReasoningLine } from '@/components/agent/reasoning-line';
import { ToolLine } from '@/components/agent/tool-line';
import { ToolWidget, widgetForOutput } from '@/components/agent/tool-widget';
import type { ChatMessageLike, ChatPartLike, ThreadItem } from '@/components/agent/types';
import { useThinkingPace } from '@/components/agent/use-thinking-pace';
import { MESSAGE_ANIMATIONS } from '@/lib/message-animations';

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
 * A message is done only when no part is still arriving or waiting on a tool,
 * so cards, actions and follow-ups stay off the screen until the answer they
 * belong to has finished.
 */
function isSettled(message: ChatMessageLike): boolean {
  return !message.parts.some((part) => {
    if (part.type === 'text' || part.type === 'reasoning') return part.state === 'streaming';
    if (part.type.startsWith('tool-')) return PENDING_TOOL_STATES.has(part.state ?? '');
    return false;
  });
}

/** The mascot state for one assistant message, from its parts. */function markStateFor(message: ChatMessageLike): MarkState {
  let runningTool = false;
  let streamingText = false;
  for (const part of message.parts) {
    if (part.type.startsWith('tool-') && part.state && RUNNING_TOOL_STATES.has(part.state)) {
      runningTool = true;
    }
    if (part.type === 'text' && part.state === 'streaming' && part.text) streamingText = true;
  }
  if (runningTool) return 'thinking';
  if (streamingText) return 'writing';
  return 'idle';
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

/** Copy and local-only thumbs, the sample's actions row. */
function Actions({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const [vote, setVote] = useState<'up' | 'down' | null>(null);
  const iconButton = 'size-7 rounded-md text-subtle hover:text-foreground';

  return (
    <div className="flex items-center gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={copied ? 'Đã sao chép' : 'Sao chép'}
        className={iconButton}
        onClick={() => {
          void navigator.clipboard?.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Phản hồi tốt"
        aria-pressed={vote === 'up'}
        className={iconButton}
        onClick={() => setVote(vote === 'up' ? null : 'up')}
      >
        <ThumbsUp className={`size-3.5 ${vote === 'up' ? 'fill-current' : ''}`} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Phản hồi chưa tốt"
        aria-pressed={vote === 'down'}
        className={iconButton}
        onClick={() => setVote(vote === 'down' ? null : 'down')}
      >
        <ThumbsDown className={`size-3.5 ${vote === 'down' ? 'fill-current' : ''}`} />
      </Button>
    </div>
  );
}

/** A model message: plain text for the person, the sample's layout for the assistant. */
export function SampleChatTurn({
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
  const settled = !isUser && isSettled(message);
  const firstTextIndex = message.parts.findIndex((part) => part.type === 'text' && part.text);
  const toolCount = message.parts.filter((part) => part.type.startsWith('tool-')).length;
  const { durationMs } = trackActivity(message.id, settled, busy);

  if (isUser) {
    return (
      <Message align="end">
        <MessageContent>
          {message.parts.map((part, index) =>
            part.type === 'text' && part.text ? (
              <Bubble key={index} align="end">
                <BubbleContent>{part.text}</BubbleContent>
              </Bubble>
            ) : null,
          )}
        </MessageContent>
      </Message>
    );
  }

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
  const answerText = message.parts
    .flatMap((part) => (part.type === 'text' && part.text ? [part.text] : []))
    .join('\n\n');

  return (
    <Message align="start">
      <MessageContent>
        <div className="flex gap-3.5">
          <Mark state={markStateFor(message)} className="mt-0.5 size-5" />
          <div className="min-w-0 flex-1 space-y-3">
            {message.parts.map((part, index) => {
              if (part.type === 'text') {
                if (!part.text) return null;
                if (index === firstTextIndex && part.state === 'streaming') {
                  return (
                    <PacedText key={index}>
                      <Markdown>{part.text}</Markdown>
                    </PacedText>
                  );
                }
                return <Markdown key={index}>{part.text}</Markdown>;
              }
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

            {settled && !busy ? <Actions text={answerText} /> : null}

            {followUps.length > 0 ? (
              <div className="flex flex-col items-start gap-1.5 pt-1">
                {followUps.map((text) => (
                  <Button
                    key={text}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onFollowUp?.(text)}
                    className="rounded-full text-[13px] font-normal text-muted-foreground hover:text-foreground"
                  >
                    <CornerDownRight className="size-3.5 text-subtle" />
                    {text}
                  </Button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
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
export function SampleTurn({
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
        <SampleChatTurn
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
