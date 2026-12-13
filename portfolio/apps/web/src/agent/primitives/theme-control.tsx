'use client';

import type { ReactNode } from 'react';
import { createChange, definePrimitive, type ChangeDetails } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';

export interface ThemeItem {
  value: string;
  label: string;
}

/** The themes the control offers, matching next-themes: light | dark | system. */
export const THEME_ITEMS: ThemeItem[] = [
  { value: 'light', label: 'Sáng' },
  { value: 'dark', label: 'Tối' },
  { value: 'system', label: 'Theo hệ thống' },
];

interface ThemeOptions {
  value?: string;
  onValueChange?: (value: string, details: ChangeDetails<'set'>) => void;
}

/**
 * The theme surface of the agent bridge: controlled state only, no pointer or
 * key handling. The Base UI Select inside owns interaction and ARIA; this
 * primitive just registers the value and the `setValue` action.
 */
const themePrimitive = definePrimitive({
  name: 'theme',
  label: 'Giao diện',
  options: {
    value: 'string',
    onValueChange: 'callback',
  },
  state: (options: ThemeOptions) => ({
    value: options.value ?? 'system',
    items: THEME_ITEMS,
  }),
  sync: (options: ThemeOptions) =>
    options.value === undefined ? {} : { value: options.value },
  api: (context) => {
    const change = createChange(context);
    return {
      setValue: (value: string) => change('value', value, { reason: 'set' }),
    };
  },
  slots: (slot) => ({
    root: slot({ role: 'group' }),
  }),
  agent: { actions: ['setValue'], closed: true },
});

const parts = createParts(themePrimitive, { root: 'div' });

export interface ThemeAgentControlProps {
  value: string;
  onValueChange?: (value: string, details: ChangeDetails<'set'>) => void;
  children: ReactNode;
}

/**
 * Wraps the theme Select so the agent bridge can read and set the theme.
 * The root is a neutral labelled group; Base UI keeps owning the Select.
 */
export function ThemeAgentControl({
  value,
  onValueChange,
  children,
}: ThemeAgentControlProps) {
  return (
    <parts.Root
      aria-label="Giao diện"
      data-agent-ref="Giao diện"
      value={value}
      onValueChange={onValueChange}
    >
      {children}
    </parts.Root>
  );
}
