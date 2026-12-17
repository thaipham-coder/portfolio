'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import type { SampleSectionId } from '@/data/sample/sections';
import { BlurFade, ease } from '../motion';

/** One numbered section of the sample page: `01` + title + an animated rule. */
export function SampleSection({
  id,
  index,
  title,
  children,
}: {
  id: SampleSectionId;
  index: number;
  title: string;
  children: ReactNode;
}) {
  const canObserve = typeof IntersectionObserver !== 'undefined';
  return (
    <section id={id} className="scroll-mt-8 py-12 sm:py-16">
      <BlurFade inView className="mb-7 flex items-baseline gap-3">
        <span className="font-mono text-xs text-subtle tabular-nums">
          {String(index).padStart(2, '0')}
        </span>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <motion.span
          initial={{ scaleX: 0 }}
          {...(canObserve
            ? { whileInView: { scaleX: 1 }, viewport: { once: true } }
            : { animate: { scaleX: 1 } })}
          transition={{ duration: 0.9, ease, delay: 0.15 }}
          className="h-px flex-1 origin-left bg-border"
        />
      </BlurFade>
      {children}
    </section>
  );
}
