'use client';

import type { ReactNode } from 'react';
import { Award } from 'lucide-react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Card } from '@thaipham-coder/ui/components/card';
import { events, experience } from '@/data/sample/portfolio';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

/** Card that becomes a link when it has an href, like the sample's work cards. */
function CardShell({ href, children }: { href?: string; children: ReactNode }) {
  const card = (
    <Card className="h-full flex-row items-start gap-4 p-5 transition-colors group-hover:border-border-strong">
      {children}
    </Card>
  );
  if (!href) return card;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="group block h-full">
      {card}
    </a>
  );
}

export function SampleExperienceSection() {
  return (
    <SampleSection id="experience" index={1} title="Experience & events">
      <p className="mb-4 text-xs font-medium text-subtle">Work</p>
      <div className="space-y-3">
        {experience.map((item, index) => (
          <BlurFade inView delay={index * 0.06} key={item.company}>
            <CardShell href={item.href}>
              {/* Bọc logo: Card có has-[>img:first-child]:pt-0 cho ảnh cover đầu card */}
              <span className="size-11 shrink-0 overflow-hidden rounded-xl ring-1 ring-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.logo}
                  alt=""
                  className="size-full object-cover"
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="flex flex-wrap items-center gap-x-2 font-medium">
                    {item.company} <Badge variant="outline">{item.type}</Badge>
                  </p>
                  <span className="text-xs text-subtle">{item.period}</span>
                </div>
                <p className="text-sm text-muted-foreground">{item.role}</p>
                <p className="mt-3 text-sm leading-6 text-foreground/75">{item.summary}</p>
              </div>
            </CardShell>
          </BlurFade>
        ))}
      </div>

      <p className="mt-10 mb-4 text-xs font-medium text-subtle">Events</p>
      <div className="space-y-3">
        {events.map((event, index) => (
          <BlurFade inView delay={0.08 + index * 0.06} key={event.title}>
            <CardShell href={event.href}>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground ring-1 ring-border">
                <Award className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="flex flex-wrap items-center gap-x-2 font-medium">
                    {event.title} <Badge variant="outline">{event.tag}</Badge>
                  </p>
                  <span className="text-xs text-subtle">{event.date}</span>
                </div>
                <p className="text-sm text-muted-foreground">{event.location}</p>
                <p className="mt-3 text-sm leading-6 text-foreground/75">{event.summary}</p>
              </div>
            </CardShell>
          </BlurFade>
        ))}
      </div>
    </SampleSection>
  );
}
