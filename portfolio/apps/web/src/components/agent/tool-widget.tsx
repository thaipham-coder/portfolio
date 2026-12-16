import type { Post } from '@thaipham-coder/blog';
import type { Slot } from '@thaipham-coder/scheduling';
import type { Experience, Project } from '@/data/profile';
import { BookingSummary } from '@/components/presentational/booking-summary';
import { ExperienceList } from '@/components/presentational/experience-list';
import { PostList } from '@/components/presentational/post-list';
import { ProjectCards } from '@/components/presentational/project-cards';

/** Kinds of read-tool output that have a card. */
export type WidgetKind = 'experience' | 'projects' | 'blog' | 'availability';

/**
 * The card a read-tool output asks for, if any. The kind alone decides:
 * `profile` and `error` outputs stay text-only, and anything without a known
 * kind renders nothing.
 */
export function widgetForOutput(output: unknown): { kind: WidgetKind } | undefined {
  if (typeof output !== 'object' || output === null) return undefined;
  const kind = (output as Record<string, unknown>).kind;
  switch (kind) {
    case 'experience':
    case 'projects':
    case 'blog':
    case 'availability':
      return { kind };
    default:
      return undefined;
  }
}

/** The output as a plain record, or null when it is another shape. */
function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** An array of objects, or null when the value is anything else. */
function objectItems(value: unknown): unknown[] | null {
  if (!Array.isArray(value)) return null;
  if (value.some((item) => typeof item !== 'object' || item === null)) return null;
  return value;
}

/**
 * The card for one read-tool output, or null. Fields are checked before
 * rendering, so a foreign object passed as output never reaches the
 * presentational components.
 */
export function ToolWidget({
  output,
  onOpenBooking,
}: {
  output: unknown;
  onOpenBooking?: () => void;
}) {
  const widget = widgetForOutput(output);
  const data = record(output);
  if (!widget || !data) return null;

  switch (widget.kind) {
    case 'experience': {
      const experiences = objectItems(data.experiences);
      if (!experiences || typeof data.education !== 'string') return null;
      return (
        <ExperienceList
          experiences={experiences as Experience[]}
          education={data.education}
        />
      );
    }
    case 'projects': {
      const items = objectItems(data.items);
      if (!items) return null;
      return <ProjectCards projects={items as Project[]} />;
    }
    case 'blog': {
      const items = objectItems(data.items);
      if (!items) return null;
      return <PostList posts={items as Post[]} />;
    }
    case 'availability': {
      const slots = objectItems(data.slots);
      const { date, timezone, error } = data;
      if (
        !slots ||
        typeof date !== 'string' ||
        typeof timezone !== 'string' ||
        (error !== undefined && typeof error !== 'string')
      ) {
        return null;
      }
      return (
        <BookingSummary
          date={date}
          slots={slots as Slot[]}
          timezone={timezone}
          error={error}
          onOpenBooking={onOpenBooking}
        />
      );
    }
  }
}
