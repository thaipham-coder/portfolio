'use client';

import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { motion } from 'motion/react';

export const ease = [0.21, 0.47, 0.32, 0.98] as const;

/**
 * Blur + fade + rise. Same idea as Magic UI's BlurFade on 21st.dev; kept as a
 * small motion helper because shadcn has no animation primitive.
 */
export function BlurFade({
  children,
  className,
  delay = 0,
  y = 8,
  inView = false,
  duration = 0.5,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  inView?: boolean;
  duration?: number;
}) {
  const hidden = { opacity: 0, y, filter: 'blur(6px)' };
  const shown = { opacity: 1, y: 0, filter: 'blur(0px)' };
  // jsdom (tests) có no IntersectionObserver: motion's whileInView throws there.
  // Cùng kiểu guard với ContentView: không có observer thì hiện luôn.
  const canObserve = typeof IntersectionObserver !== 'undefined';
  return (
    <motion.div
      initial={hidden}
      {...(inView && canObserve
        ? { whileInView: shown, viewport: { once: true, margin: '-60px' } }
        : { animate: shown })}
      transition={{ duration, delay, ease }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Per-word blur-in for headlines. */
export function TextReveal({
  text,
  className,
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const words = text.split(' ');
  return (
    <span className={className} aria-label={text}>
      {words.map((word, index) => (
        // Khoảng trắng là text node GIỮA các span inline-block: đặt trong span
        // thì bị trim ở cuối hộp và các từ dính liền khi render.
        <Fragment key={index}>
          <motion.span
            aria-hidden
            className="inline-block"
            initial={{ opacity: 0, filter: 'blur(8px)', y: 6 }}
            animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
            transition={{ duration: 0.6, delay: delay + index * 0.07, ease }}
          >
            {word}
          </motion.span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </span>
  );
}
