'use client';

import { motion, useReducedMotion } from 'motion/react';
import { Card } from '@thaipham-coder/ui/components/card';
import { cn } from '@thaipham-coder/ui/lib/utils';
import { referenceCards } from '@/data/sample/portfolio';
import { BlurFade } from '../motion';

/* Three blurred cards fanned into an arch: the outer two smaller, lower and
   tilted out, the middle one on top. They start stacked and fan out when
   scrolled into view, and spread a little on hover. Each card turns from its
   bottom edge, like cards held in a hand. */
const POSES = {
  stacked: [
    { x: 0, y: 10, rotate: 0, scale: 0.88 },
    { x: 0, y: 0, rotate: 0, scale: 1 },
    { x: 0, y: 10, rotate: 0, scale: 0.88 },
  ],
  fanned: [
    { x: -82, y: 10, rotate: -10, scale: 0.88 },
    { x: 0, y: 0, rotate: 0, scale: 1 },
    { x: 82, y: 10, rotate: 10, scale: 0.88 },
  ],
  spread: [
    { x: -102, y: 14, rotate: -14, scale: 0.88 },
    { x: 0, y: -6, rotate: 0, scale: 1.02 },
    { x: 102, y: 14, rotate: 14, scale: 0.88 },
  ],
};
const spring = { type: 'spring', stiffness: 240, damping: 24 } as const;

export function SampleReferenceFan() {
  const still = useReducedMotion() ?? false;
  // jsdom has no IntersectionObserver: skip whileInView there (initial stays the same).
  const canObserve = typeof IntersectionObserver !== 'undefined';
  const description = referenceCards
    .map((c) => (c.from ? `${c.label} from ${c.from}` : c.label))
    .join(', ');

  return (
    <div>
      <motion.div
        role="img"
        aria-label={`Blurred previews: ${description}`}
        className="relative mx-auto h-[214px] w-full max-w-[360px]"
        initial="stacked"
        {...(canObserve ? { whileInView: 'fanned', viewport: { once: true, margin: '-80px' } } : {})}
        whileHover={still ? undefined : 'spread'}
        transition={still ? { duration: 0 } : undefined}
      >
        {referenceCards.map((card, index) => (
          <motion.div
            key={card.src}
            custom={index}
            variants={{
              stacked: POSES.stacked[index],
              fanned: POSES.fanned[index],
              spread: POSES.spread[index],
            }}
            transition={still ? { duration: 0 } : { ...spring, delay: index === 1 ? 0 : 0.06 }}
            style={{ transformOrigin: '50% 100%' }}
            className={cn('absolute top-0 left-1/2 -ml-[68px] w-[136px]', index === 1 && 'z-10')}
          >
            <Card className="aspect-[5/7] gap-0 overflow-hidden rounded-xl border-border/60 bg-surface p-0 shadow-[0_10px_30px_-14px_rgb(0_0_0/0.45)] dark:bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={card.src} alt="" draggable={false} className="size-full object-cover" />
            </Card>
          </motion.div>
        ))}
      </motion.div>
      <BlurFade inView>
        <p className="mx-auto mt-6 max-w-md text-center text-sm text-balance text-muted-foreground">
          A character reference from Steam Explorers and a work experience certificate from
          Hometown Pharmacy, sent on request.
        </p>
      </BlurFade>
    </div>
  );
}
