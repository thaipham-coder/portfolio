'use client';

import { Badge } from '@thaipham-coder/ui/components/badge';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@thaipham-coder/ui/components/avatar';
import { Card } from '@thaipham-coder/ui/components/card';
import { asset } from '@/data/assets';
import { profile } from '@/data/profile';
import { EXPERIENCE_BADGES } from '@/data/site';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

/** Company marks downloaded from the companies' own sites; others fall back to initials. */
const LOGOS: Readonly<Record<string, string | undefined>> = {
  D2DHOME: asset('logos/d2dhome.png'),
  BFI: asset('logos/beyours.png'),
};

function CompanyLogo({ company }: { company: string }) {
  const src = LOGOS[company];
  return (
    <Avatar className="size-11 shrink-0 rounded-xl ring-1 ring-border">
      {src ? <AvatarImage src={src} alt="" className="rounded-xl" /> : null}
      <AvatarFallback className="rounded-xl text-sm font-semibold">
        {company.slice(0, 1)}
      </AvatarFallback>
    </Avatar>
  );
}

export function SampleExperienceSection() {
  return (
    <SampleSection id="experience" index={1} title="Kinh nghiệm">
      <p className="mb-4 text-xs font-medium text-subtle">Công việc</p>
      <div className="space-y-3">
        {profile.experiences.map((experience, index) => {
          const badge = EXPERIENCE_BADGES[experience.company];
          return (
            <BlurFade inView delay={index * 0.06} key={experience.company}>
              <Card className="h-full flex-row items-start gap-4 p-5">
                <CompanyLogo company={experience.company} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <p className="flex flex-wrap items-center gap-x-2 font-medium">
                      {experience.company}
                      {badge ? <Badge variant="outline">{badge}</Badge> : null}
                    </p>
                    <span className="text-xs text-subtle">{experience.period}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{experience.role}</p>
                  <p className="mt-3 text-sm leading-6 text-foreground/75">
                    {experience.description}
                  </p>
                </div>
              </Card>
            </BlurFade>
          );
        })}
      </div>
    </SampleSection>
  );
}
