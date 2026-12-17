'use client';

import { Avatar, AvatarFallback } from '@thaipham-coder/ui/components/avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@thaipham-coder/ui/components/tooltip';
import { certificatePreviews, educationGroups } from '@/data/sample/portfolio';
import { BlurFade } from '../motion';
import { SampleReferenceFan } from './reference-fan';
import { SampleSection } from './section';

export function SampleEducationSection() {
  return (
    <SampleSection id="education" index={4} title="Education & certificates">
      <TooltipProvider>
        <div className="grid gap-10 sm:grid-cols-2 sm:gap-8">
          {educationGroups.map((group, groupIndex) => (
            <div key={group.label}>
              <BlurFade inView delay={groupIndex * 0.05}>
                <p className="mb-4 text-xs font-medium text-subtle">{group.label}</p>
              </BlurFade>
              {group.items.length === 0 ? (
                // nothing to list yet (university goes here later)
                <BlurFade inView delay={groupIndex * 0.05}>
                  <div className="grid h-28 place-items-center rounded-xl border border-dashed border-border-strong text-sm text-subtle">
                    Coming soon
                  </div>
                </BlurFade>
              ) : (
                <div className="relative ml-3 border-l border-border">
                  {group.items.map((item, index) => {
                    const preview = certificatePreviews[item.title];
                    const link = (
                      <a href={item.href} target="_blank" rel="noreferrer" className="group block">
                        <Avatar className="absolute top-0 -left-[12.5px] size-6 bg-background ring-1 ring-border">
                          <AvatarFallback className="text-[10px] font-semibold">
                            {item.org[0]}
                          </AvatarFallback>
                        </Avatar>
                        <p className="font-medium decoration-border-strong underline-offset-4 group-hover:underline">
                          {item.title}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {item.org} · {item.period}
                        </p>
                      </a>
                    );
                    return (
                      <BlurFade
                        inView
                        delay={groupIndex * 0.05 + index * 0.05}
                        key={item.title}
                        className="relative pb-6 pl-7 last:pb-0"
                      >
                        {preview ? (
                          <Tooltip>
                            <TooltipTrigger render={link} />
                            <TooltipContent className="max-w-[340px] bg-transparent p-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={preview.src}
                                alt=""
                                width={preview.width}
                                height={preview.height}
                                className="h-auto w-full rounded-xl border border-border"
                              />
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          link
                        )}
                      </BlurFade>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </TooltipProvider>

      <div id="references" className="mt-14 scroll-mt-24">
        <BlurFade inView>
          <p className="mb-6 text-xs font-medium text-subtle">References</p>
        </BlurFade>
        <SampleReferenceFan />
      </div>
    </SampleSection>
  );
}
