'use client';

import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from '@thaipham-coder/ui/components/input-group';

/**
 * The console's prompt box: a textarea that submits on Enter (Shift+Enter
 * keeps the newline) plus a submit button and model status lines.
 */
export function AgentPromptInput({
  value,
  onValueChange,
  onSubmit,
  busy,
  error,
  label = 'Lệnh',
  onStop,
  focusToken,
}: {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  error?: boolean;
  label?: string;
  onStop?: () => void;
  focusToken?: number;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (focusToken) textareaRef.current?.focus();
  }, [focusToken]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter that commits an IME composition (common with Vietnamese input)
    // must reach the composition, not the form.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  return (
    <form aria-label="Console lệnh" onSubmit={handleSubmit}>
      <InputGroup>
        <InputGroupTextarea
          ref={textareaRef}
          aria-label={label}
          value={value}
          placeholder="/snapshot hoặc câu hỏi"
          autoComplete="off"
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <InputGroupAddon align="block-end" className="justify-between gap-2">
          {busy ? <InputGroupText className="text-xs">Model đang trả lời...</InputGroupText> : null}
          {error ? (
            <InputGroupText className="text-xs text-destructive">
              Model gặp lỗi; gõ lệnh vẫn chạy bình thường.
            </InputGroupText>
          ) : null}
          {busy && onStop ? (
            <InputGroupButton
              type="button"
              aria-label="Dừng"
              variant="outline"
              size="sm"
              className="ml-auto"
              onClick={onStop}
            >
              Dừng
            </InputGroupButton>
          ) : null}
          <InputGroupButton
            type="submit"
            aria-label="Gửi"
            variant="default"
            size="sm"
            className={busy && onStop ? undefined : 'ml-auto'}
          >
            Gửi
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
