import type { ReactNode } from 'react';

export interface ContainerProps {
  children: ReactNode;
  className?: string;
}

export function Container({ children, className }: ContainerProps) {
  const classes = ['mx-auto w-full max-w-5xl px-6 sm:px-8', className]
    .filter(Boolean)
    .join(' ');

  return <div className={classes}>{children}</div>;
}
