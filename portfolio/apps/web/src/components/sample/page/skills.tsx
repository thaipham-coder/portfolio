'use client';

import { ArrowUpRight } from 'lucide-react';
import { badgeVariants } from '@thaipham-coder/ui/components/badge';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@thaipham-coder/ui/components/hover-card';
import { SKILL_GROUPS, SKILL_INFO } from '@/data/site';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

/**
 * One skill chip with its explanation in a HoverCard. There is no
 * "Used in my projects" block: the site has no per-skill project data.
 */
function SkillChip({ skill }: { skill: string }) {
  const info = SKILL_INFO[skill];
  const chip = info?.href ? (
    <a
      href={info.href}
      target="_blank"
      rel="noreferrer"
      className={badgeVariants({ variant: 'outline', className: 'cursor-help px-3 py-1.5 text-sm' })}
    >
      {skill}
    </a>
  ) : (
    <span className={badgeVariants({ variant: 'outline', className: 'cursor-help px-3 py-1.5 text-sm' })}>
      {skill}
    </span>
  );
  if (!info) return chip;

  return (
    <HoverCard>
      <HoverCardTrigger render={chip} />
      <HoverCardContent className="w-80">
        <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">Kỹ năng</p>
        <p className="mt-1 text-[15px] leading-5 font-semibold tracking-tight">{skill}</p>
        <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">{info.what}</p>
        <div className="mt-3">
          <p className="text-[10.5px] font-medium text-subtle">Dùng cho</p>
          <p className="mt-0.5 text-xs leading-[18px] text-muted-foreground">{info.uses}</p>
        </div>
        {info.href && info.linkLabel ? (
          <a
            href={info.href}
            target="_blank"
            rel="noreferrer"
            className="group/link mt-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {info.linkLabel}
            <ArrowUpRight className="size-3 transition-transform group-hover/link:translate-x-px group-hover/link:-translate-y-px" />
          </a>
        ) : null}
      </HoverCardContent>
    </HoverCard>
  );
}

export function SampleSkillsSection() {
  return (
    <SampleSection id="skills" index={6} title="Kỹ năng">
      <div className="space-y-6">
        {SKILL_GROUPS.map(({ group, skills }) => (
          <div key={group}>
            <BlurFade inView>
              <p className="mb-2.5 text-xs font-medium text-subtle">{group}</p>
            </BlurFade>
            <BlurFade inView>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <SkillChip key={skill} skill={skill} />
                ))}
              </div>
            </BlurFade>
          </div>
        ))}
      </div>
    </SampleSection>
  );
}
