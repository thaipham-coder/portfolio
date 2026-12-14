import type { Variants } from 'motion/react';

const slideUp: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] },
  },
};

export const MESSAGE_ANIMATIONS = {
  'slide-up': { variants: slideUp },
} as const;
