import type { ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'ghost';

export interface ButtonProps {
  href?: string;
  children: ReactNode;
  variant?: ButtonVariant;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-slate-900 text-white hover:bg-slate-700 focus-visible:outline-slate-900',
  ghost:
    'border border-slate-300 bg-transparent text-slate-900 hover:bg-slate-100 focus-visible:outline-slate-300',
};

export function Button({ href, children, variant = 'primary' }: ButtonProps) {
  const classes = [
    'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
    VARIANT_CLASSES[variant],
  ].join(' ');

  if (href) {
    return (
      <a href={href} className={classes}>
        {children}
      </a>
    );
  }

  return (
    <button type="button" className={classes}>
      {children}
    </button>
  );
}
