'use client';

import { FileText, GraduationCap } from 'lucide-react';
import { Card } from '@thaipham-coder/ui/components/card';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@thaipham-coder/ui/components/hover-card';
import { profile } from '@/data/profile';
import { CERTIFICATIONS, type Certification } from '@/data/site';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

/** "2024-02-18" → "18 tháng 2, 2024" (không qua Date để khỏi lệch múi giờ). */
function formatCertDate(value: string): string {
  const [year = '', month = '1', day = '1'] = value.split('-');
  return `${day} tháng ${Number(month)}, ${year}`;
}

function CertificationItem({ cert }: { cert: Certification }) {
  return (
    <div className="relative pb-6 pl-7 last:pb-0">
      <span
        aria-hidden
        className="absolute top-0 -left-[12.5px] grid size-6 place-items-center rounded-full bg-surface text-[7px] font-bold tracking-tight text-muted-foreground ring-1 ring-border"
      >
        {cert.issuer}
      </span>
      <div className="flex items-start justify-between gap-2">
        <HoverCard>
          <HoverCardTrigger
            render={
              <a href={cert.href} target="_blank" rel="noreferrer" className="group block">
                <p className="font-medium leading-snug decoration-border-strong underline-offset-4 group-hover:underline">
                  {cert.title}
                </p>
                <p className="text-sm text-muted-foreground">
                  {cert.issuer} · {formatCertDate(cert.date)}
                </p>
              </a>
            }
          />
          <HoverCardContent className="w-[340px] overflow-hidden p-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cert.preview}
              alt={`Chứng chỉ ${cert.title}`}
              width={800}
              height={618}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full"
            />
          </HoverCardContent>
        </HoverCard>
        <a
          href={cert.pdf}
          target="_blank"
          rel="noreferrer"
          aria-label={`Mở PDF: ${cert.title}`}
          className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-subtle ring-1 ring-border transition-colors hover:text-foreground"
        >
          <FileText className="size-3.5" />
        </a>
      </div>
    </div>
  );
}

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
            <div className="relative ml-3 border-l border-border">
              {CERTIFICATIONS.map((cert) => (
                <CertificationItem key={cert.title} cert={cert} />
              ))}
            </div>
          </BlurFade>
        </div>
      </div>
    </SampleSection>
  );
}
