import type { Post } from '@thaipham-coder/blog';
import type { Slot } from '@thaipham-coder/scheduling';
import type { Experience, Project } from '@/data/profile';
import { BookingSummary } from '@/components/presentational/booking-summary';
import { ExperienceList } from '@/components/presentational/experience-list';
import { PostList } from '@/components/presentational/post-list';
import { ProjectCards } from '@/components/presentational/project-cards';

/** Kinds of read-tool output that have a card. */
export type WidgetKind = 'experience' | 'projects' | 'blog' | 'availability';

/** A read-tool output that was validated as the props of one card. */
export type Widget =
  | { kind: 'experience'; experiences: Experience[]; education: string }
  | { kind: 'projects'; items: Project[] }
  | { kind: 'blog'; items: Post[] }
  | {
      kind: 'availability';
      date: string;
      slots: Slot[];
      timezone: string;
      error?: string;
    };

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
 * The card a read-tool output asks for, if any, with the fields the card reads
 * already checked. `profile` and `error` outputs stay text-only, and a
 * malformed object renders nothing instead of shadowing an earlier card.
 */
export function widgetForOutput(output: unknown): Widget | undefined {
  const data = record(output);
  if (!data) return undefined;

  switch (data.kind) {
    case 'experience': {
      const experiences = objectItems(data.experiences);
      if (!experiences || typeof data.education !== 'string') return undefined;
      return {
        kind: 'experience',
        experiences: experiences as Experience[],
        education: data.education,
      };
    }
    case 'projects': {
      const items = objectItems(data.items);
      return items ? { kind: 'projects', items: items as Project[] } : undefined;
    }
    case 'blog': {
      const items = objectItems(data.items);
      return items ? { kind: 'blog', items: items as Post[] } : undefined;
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
        return undefined;
      }
      return {
        kind: 'availability',
        date,
        slots: slots as Slot[],
        timezone,
        ...(error === undefined ? {} : { error }),
      };
    }
    default:
      return undefined;
  }
}

/**
 * The card for one read-tool output, or null. The output is validated by
 * `widgetForOutput` first, so a foreign object never reaches the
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
  if (!widget) return null;

  switch (widget.kind) {
    case 'experience':
      return (
        <ExperienceList
          experiences={widget.experiences}
          education={widget.education}
        />
      );
    case 'projects':
      return <ProjectCards projects={widget.items} />;
    case 'blog':
      return <PostList posts={widget.items} />;
    case 'availability':
      return (
        <BookingSummary
          date={widget.date}
          slots={widget.slots}
          timezone={widget.timezone}
          error={widget.error}
          onOpenBooking={onOpenBooking}
        />
      );
  }
}
