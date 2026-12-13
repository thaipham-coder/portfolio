'use client';

import type { ReactNode } from 'react';
import { createChange, definePrimitive, type ChangeDetails } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';

export interface ProjectFilterItem {
  value: string;
  label: string;
}

/** The filter value that shows every project. */
export const ALL_TAGS = 'all';

interface ProjectFilterOptions {
  value?: string;
  items?: ProjectFilterItem[];
  onValueChange?: (value: string, details: ChangeDetails<'set'>) => void;
}

/**
 * The project filter surface of the agent bridge: controlled state only, no
 * pointer or key handling. The Base UI Select inside owns interaction and
 * ARIA; this primitive just registers the value, its items and the
 * `setValue`/`clear` actions.
 */
const projectFilterPrimitive = definePrimitive({
  name: 'project-filter',
  options: {
    value: 'string',
    items: 'value',
    onValueChange: 'callback',
  },
  state: (options: ProjectFilterOptions) => ({
    value: options.value ?? ALL_TAGS,
    items: options.items ?? [],
  }),
  sync: (options: ProjectFilterOptions) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.items === undefined ? {} : { items: options.items }),
  }),
  api: (context) => {
    const change = createChange(context);
    return {
      setValue: (value: string) => change('value', value, { reason: 'set' }),
      clear: () => change('value', ALL_TAGS, { reason: 'set' }),
    };
  },
  slots: (slot) => ({
    root: slot({ role: 'group' }),
  }),
  agent: { actions: ['setValue', 'clear'], closed: true },
});

const parts = createParts(projectFilterPrimitive, { root: 'div' });

export interface ProjectFilterAgentControlProps {
  value: string;
  items: ProjectFilterItem[];
  onValueChange?: (value: string, details: ChangeDetails<'set'>) => void;
  children: ReactNode;
}

/**
 * Wraps the project filter Select so the agent bridge can read and set it.
 * The root is a neutral labelled group; Base UI keeps owning the Select.
 */
export function ProjectFilterAgentControl({
  value,
  items,
  onValueChange,
  children,
}: ProjectFilterAgentControlProps) {
  return (
    <parts.Root
      aria-label="Lọc dự án"
      data-agent-ref="Lọc dự án"
      value={value}
      items={items}
      onValueChange={onValueChange}
    >
      {children}
    </parts.Root>
  );
}
