'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Square } from 'lucide-react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '@thaipham-coder/ui/components/input-group';

const PLACEHOLDERS = [
  'Hỏi về kinh nghiệm của Hồng Thái…',
  'Dự án nào đáng xem nhất?',
  'Anh ấy đã làm việc ở đâu?',
  'Tech stack của anh ấy gồm gì?',
];

/** Placeholder that cycles through questions, like the sample's composer. */
function RotatingPlaceholder() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % PLACEHOLDERS.length), 3200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-4 top-3.5 overflow-hidden text-[15px] leading-6 text-subtle"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={index}
          initial={{ y: 10, opacity: 0, filter: 'blur(4px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: -10, opacity: 0, filter: 'blur(4px)' }}
          transition={{ duration: 0.35 }}
          className="block truncate"
        >
          {PLACEHOLDERS[index]}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/**
 * The sample's prompt box on shadcn's InputGroup: rounded surface, rotating
 * placeholder, a round send/stop button. Enter sends, Shift+Enter keeps the
 * newline, and an IME composition is never cut short.
 */
export function SampleComposer({
  value,
  onValueChange,
  onSubmit,
  busy,
  onStop,
  focusToken,
}: {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  onStop?: () => void;
  focusToken?: number;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (focusToken) textareaRef.current?.focus();
  }, [focusToken]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter that commits an IME composition (common with Vietnamese input)
    // must reach the composition, not the form.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onSubmit();
  }

  return (
    <InputGroup className="relative rounded-[22px] border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.18)] transition-[border-color,box-shadow] duration-200 focus-within:border-border-strong">
      <div className="relative flex w-full min-w-0 flex-1 flex-col">
        <InputGroupTextarea
          ref={textareaRef}
          aria-label="Lệnh"
          value={value}
          placeholder=""
          autoComplete="off"
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-[72px] pt-3.5 pb-1 text-[15px] leading-6"
        />
        {!value && <RotatingPlaceholder />}
      </div>
      <InputGroupAddon align="block-end" className="justify-end px-2.5 pb-2.5">
        {busy && onStop ? (
          <InputGroupButton
            type="button"
            aria-label="Dừng"
            variant="default"
            size="sm"
            className="size-8 rounded-full"
            onClick={onStop}
          >
            <Square className="size-3 fill-current" />
          </InputGroupButton>
        ) : (
          <InputGroupButton
            type="button"
            aria-label="Gửi"
            variant="default"
            size="sm"
            className="size-8 rounded-full"
            onClick={onSubmit}
          >
            <ArrowUp className="size-4" />
          </InputGroupButton>
        )}
      </InputGroupAddon>
    </InputGroup>
  );
}
