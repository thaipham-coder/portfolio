import type { Experience } from '@/data/profile';

export interface ExperienceListProps {
  experiences: Experience[];
  education: string;
}

/**
 * Work history and education, pure markup: the page owns the section wrapper
 * and heading, this list owns only the entries.
 */
export function ExperienceList({ experiences, education }: ExperienceListProps) {
  return (
    <>
      <ol className="flex flex-col gap-6">
        {experiences.map((experience) => (
          <li
            key={`${experience.company}-${experience.period}`}
            className="rounded-2xl border border-border bg-card p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">
                {experience.company}
              </h2>
              <span className="text-sm text-muted-foreground">
                {experience.period}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-primary">
              {experience.role}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {experience.description}
            </p>
          </li>
        ))}
      </ol>

      <section className="rounded-2xl border border-border bg-muted p-6">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-primary">
          Học vấn
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">{education}</p>
      </section>
    </>
  );
}
