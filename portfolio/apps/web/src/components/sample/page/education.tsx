'use client';

import { GraduationCap } from 'lucide-react';
import { Card } from '@thaipham-coder/ui/components/card';
import { profile } from '@/data/profile';
import { BlurFade } from '../motion';
import { SampleComingSoon } from './coming-soon';
import { SampleSection } from './section';

export function SampleEducationSection() {
  return (
    <SampleSection id="education" index={5} title="Học vấn & chứng chỉ">
      <div className="grid gap-10 sm:grid-cols-2 sm:gap-8">
        <div>
          <BlurFade inView>
            <p className="mb-4 text-xs font-medium text-subtle">Học vấn</p>
          </BlurFade>
          <BlurFade inView delay={0.05}>
            <Card className="flex-row items-start gap-3 p-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground ring-1 ring-border">
                <GraduationCap className="size-4" />
              </span>
              <p className="text-sm leading-6">{profile.education}</p>
            </Card>
          </BlurFade>
        </div>
        <div>
          <BlurFade inView delay={0.05}>
            <p className="mb-4 text-xs font-medium text-subtle">Chứng chỉ</p>
          </BlurFade>
          <BlurFade inView delay={0.1}>
            <SampleComingSoon />
          </BlurFade>
        </div>
      </div>
    </SampleSection>
  );
}
