'use client';

import { ArrowUpRight } from 'lucide-react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Card } from '@thaipham-coder/ui/components/card';
import { cn } from '@thaipham-coder/ui/lib/utils';
import { publications } from '@/data/sample/portfolio';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

export function SampleResearchSection() {
  return (
    <SampleSection id="research" index={3} title="Research">
      <div className="space-y-3">
        {publications.map((publication, index) => (
          <BlurFade inView delay={index * 0.06} key={publication.title}>
            <a href={publication.href} target="_blank" rel="noreferrer" className="group block">
              <Card className="gap-0 p-5 transition-colors group-hover:border-border-strong">
                <div className="flex items-center justify-between gap-3">
                  <Badge variant="outline" className="gap-1.5">
                    <span
                      className={cn(
                        'size-1.5 rounded-full',
                        publication.status === 'In progress' ? 'bg-foreground' : 'ring-1 ring-subtle',
                      )}
                    />
                    {publication.status}
                  </Badge>
                  <ArrowUpRight className="size-4 text-subtle transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                </div>
                <h3 className="mt-3 font-medium leading-snug">{publication.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{publication.summary}</p>
              </Card>
            </a>
          </BlurFade>
        ))}
      </div>
    </SampleSection>
  );
}
