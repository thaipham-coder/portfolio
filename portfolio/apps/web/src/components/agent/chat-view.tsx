'use client';

import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Bubble, BubbleContent } from '@thaipham-coder/ui/components/bubble';
import { Empty, EmptyHeader, EmptyTitle } from '@thaipham-coder/ui/components/empty';
import { Message, MessageContent } from '@thaipham-coder/ui/components/message';
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@thaipham-coder/ui/components/message-scroller';
import { ActivityTimeline } from '@/components/activity-timeline';
import { MESSAGE_ANIMATIONS } from '@/lib/message-animations';
import { Markdown } from './markdown';
import type { ChatMessageLike, ThreadItem } from './types';

const MotionMessageScrollerItem = motion.create(MessageScrollerItem);

/** A model message: plain text for the person, markdown for the assistant. */
function ChatTurn({ message }: { message: ChatMessageLike }) {
  const isUser = message.role === 'user';

  return (
    <Message align={isUser ? 'end' : 'start'}>
      <MessageContent>
        {message.parts.map((part, index) => {
          if (part.type !== 'text' || !part.text) return null;
          return isUser ? (
            <Bubble key={index} align="end">
              <BubbleContent>{part.text}</BubbleContent>
            </Bubble>
          ) : (
            <Markdown key={index}>{part.text}</Markdown>
          );
        })}
      </MessageContent>
    </Message>
  );
}

/** A typed command and the activity it produced. */
function CommandTurn({ item }: { item: Extract<ThreadItem, { kind: 'command' }> }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Badge variant="outline" className="w-fit font-mono">
        {item.command}
      </Badge>
      <ActivityTimeline events={item.events} />
    </div>
  );
}

/** One turn of the thread, animated in unless the person prefers less motion. */
function ThreadTurn({ item }: { item: ThreadItem }) {
  const reduceMotion = useReducedMotion();

  return (
    <MotionMessageScrollerItem
      messageId={item.id}
      scrollAnchor={item.kind === 'command' || item.message.role === 'user'}
      variants={MESSAGE_ANIMATIONS['slide-up'].variants}
      initial={reduceMotion ? false : 'initial'}
      animate="animate"
    >
      {item.kind === 'command' ? <CommandTurn item={item} /> : <ChatTurn message={item.message} />}
    </MotionMessageScrollerItem>
  );
}

/** The console thread: model messages and typed commands, oldest first. */
export function ChatView({
  items,
  emptyLabel,
}: {
  items: readonly ThreadItem[];
  emptyLabel: string;
}) {
  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller>
        <MessageScrollerViewport aria-label="Hội thoại">
          <MessageScrollerContent className="gap-3 p-2 text-xs">
            {items.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>{emptyLabel}</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              items.map((item) => <ThreadTurn key={item.id} item={item} />)
            )}
          </MessageScrollerContent>
        </MessageScrollerViewport>
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
