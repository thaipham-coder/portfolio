'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight, Briefcase, Cpu, Folder, Hammer } from 'lucide-react';
import { Mark } from './mark';
import { STARTER_PROMPTS, type StarterPromptIcon } from './starter-prompts';

const ICONS: Record<StarterPromptIcon, LucideIcon> = {
  briefcase: Briefcase,
  cpu: Cpu,
  folder: Folder,
  hammer: Hammer,
};

const KBD = 'rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]';

/**
 * The empty inline thread: who the agent is, starter questions grounded in
 * the profile, and the prompt input (`children`) inside the same centered
 * stack. Once the thread has messages the input is pinned below instead.
 */
export function AgentWelcome({
  onSubmit,
  children,
}: {
  onSubmit: (text: string) => void;
  children?: ReactNode;
}) {
  return (
    // The scroll container itself must not center its content: `justify-center`
    // on overflow splits the clipped area above and below, making the top
    // unreachable. `m-auto` on the inner column centers when it fits and
    // collapses to 0 when it doesn't, so everything stays scrollable.
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto rounded-lg p-6">
      <div aria-hidden className="dot-grid pointer-events-none absolute inset-0" />
      <div className="relative m-auto flex w-full flex-col items-center gap-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <Mark state="idle" className="size-16" />
          <h1 className="text-3xl font-semibold tracking-tight">
            Xin chào, mình là agent của Hồng Thái.
          </h1>
          <p className="max-w-md text-[15px] leading-6 text-balance text-muted-foreground">
            Hỏi mình về kinh nghiệm, dự án hay bài viết của Hồng Thái, hoặc nhờ mình điều hướng
            trang.
          </p>
        </div>
        <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2">
          {STARTER_PROMPTS.map((prompt) => {
            const Icon = ICONS[prompt.icon];
            return (
              <button
                key={prompt.label}
                type="button"
                className="group flex w-full items-center gap-3 rounded-xl border border-border bg-surface/50 px-3.5 py-3 text-left text-sm text-muted-foreground backdrop-blur-sm transition-colors hover:border-border-strong hover:bg-surface hover:text-foreground"
                onClick={() => onSubmit(prompt.label)}
              >
                <Icon
                  aria-hidden
                  className="size-4 shrink-0 text-subtle transition-colors group-hover:text-foreground"
                />
                <span className="flex-1">{prompt.label}</span>
                <ArrowUpRight
                  aria-hidden
                  className="size-4 -translate-x-1 text-subtle opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                />
              </button>
            );
          })}
        </div>
        <div className="w-full max-w-2xl">{children}</div>
        <p className="text-xs text-subtle">
          Press <kbd className={KBD}>/</kbd> to type · <kbd className={KBD}>⌘B</kbd> to toggle the
          sidebar
        </p>
      </div>
    </div>
  );
}
