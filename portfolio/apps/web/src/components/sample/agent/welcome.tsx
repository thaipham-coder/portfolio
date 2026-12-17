'use client';

import type { ReactNode } from 'react';
import { ArrowUpRight, Briefcase, Cpu, Folder, Hammer } from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@thaipham-coder/ui/components/avatar';
import { Button } from '@thaipham-coder/ui/components/button';
import { Mark } from '@/components/agent/mark';
import { STARTER_PROMPTS, type StarterPromptIcon } from '@/components/agent/starter-prompts';
import { profile } from '@/data/sample/portfolio';
import { TextReveal } from '../motion';

const ICONS: Record<StarterPromptIcon, typeof Briefcase> = {
  briefcase: Briefcase,
  cpu: Cpu,
  folder: Folder,
  hammer: Hammer,
};

const KBD = 'rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]';

/**
 * The sample's empty chat screen: avatar with the agent badge, greeting,
 * the prompt input (`children`), starter questions and the keyboard hint.
 * The greeting and starters stay the app's own, because the agent is.
 */
export function SampleWelcome({
  onSubmit,
  children,
}: {
  onSubmit: (text: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-10 pb-[12vh]">
      <div aria-hidden className="dot-grid pointer-events-none absolute inset-0" />
      <div className="relative z-10 m-auto flex w-full max-w-2xl flex-col items-center">
        <div className="relative mb-6">
          <Avatar className="size-16 ring-1 ring-border">
            <AvatarImage src={profile.avatar} alt="" />
            <AvatarFallback>AM</AvatarFallback>
          </Avatar>
          <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-accent text-accent-foreground ring-[3px] ring-background">
            <Mark state="idle" className="size-4" />
          </span>
        </div>

        <h1 className="text-center text-3xl font-semibold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.1]">
          <TextReveal text="Xin chào, mình là agent của Hồng Thái." delay={0.1} />
        </h1>
        <p className="mt-3 max-w-md text-center text-[15px] leading-6 text-muted-foreground">
          Hỏi mình về kinh nghiệm, dự án hay bài viết của Hồng Thái.
        </p>

        <div className="mt-8 w-full">{children}</div>

        <div className="mt-4 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
          {STARTER_PROMPTS.map((prompt) => {
            const Icon = ICONS[prompt.icon];
            return (
              <Button
                key={prompt.label}
                type="button"
                variant="outline"
                onClick={() => onSubmit(prompt.label)}
                className="group h-auto w-full items-center justify-start gap-3 rounded-xl bg-surface/50 px-3.5 py-3 text-left text-sm font-normal text-muted-foreground backdrop-blur-sm hover:bg-surface hover:text-foreground"
              >
                <Icon className="size-4 shrink-0 text-subtle transition-colors group-hover:text-foreground" />
                <span className="flex-1">{prompt.label}</span>
                <ArrowUpRight className="size-4 -translate-x-1 text-subtle opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
              </Button>
            );
          })}
        </div>

        <p className="mt-6 text-xs text-subtle">
          Press <kbd className={KBD}>/</kbd> to type · <kbd className={KBD}>⌘B</kbd> to toggle the
          sidebar
        </p>
      </div>
    </div>
  );
}
