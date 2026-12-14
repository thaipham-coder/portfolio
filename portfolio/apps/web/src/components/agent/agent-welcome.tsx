'use client';

import type { LucideIcon } from 'lucide-react';
import { Briefcase, Cpu, Folder, Hammer } from 'lucide-react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Button } from '@thaipham-coder/ui/components/button';
import { STARTER_PROMPTS, type StarterPromptIcon } from './starter-prompts';

const ICONS: Record<StarterPromptIcon, LucideIcon> = {
  briefcase: Briefcase,
  cpu: Cpu,
  folder: Folder,
  hammer: Hammer,
};

/**
 * The empty inline thread: who the agent is, plus starter questions grounded
 * in the profile. The prompt input lives in the console below, not here.
 */
export function AgentWelcome({ onSubmit }: { onSubmit: (text: string) => void }) {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-6 overflow-hidden rounded-lg p-6 text-center">
      <div aria-hidden className="dot-grid pointer-events-none absolute inset-0" />
      <div className="relative flex flex-col items-center gap-3">
        <Badge
          variant="outline"
          className="grid size-10 place-items-center rounded-full text-sm font-medium"
        >
          HT
        </Badge>
        <h2 className="text-base font-medium tracking-tight">
          Xin chào, mình là agent của Hồng Thái.
        </h2>
        <p className="max-w-sm text-sm text-balance text-muted-foreground">
          Hỏi mình về kinh nghiệm, dự án hay bài viết của Hồng Thái, hoặc nhờ mình điều hướng trang.
        </p>
      </div>
      <div className="relative grid w-full max-w-lg gap-2 sm:grid-cols-2">
        {STARTER_PROMPTS.map((prompt) => {
          const Icon = ICONS[prompt.icon];
          return (
            <Button
              key={prompt.label}
              type="button"
              variant="outline"
              className="h-auto min-h-14 justify-start gap-2.5 px-3 py-2.5 text-left text-sm font-normal whitespace-normal"
              onClick={() => onSubmit(prompt.label)}
            >
              <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              {prompt.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
