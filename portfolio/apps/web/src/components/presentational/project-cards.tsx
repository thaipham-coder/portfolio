import { ProjectCard } from "@thaipham-coder/ui/components/ProjectCard";
import type { Project } from "@/data/profile";

export interface ProjectCardsProps {
  projects: Project[];
  expandedSlug?: string | null;
  onExpand?: (slug: string | null) => void;
}

/**
 * The project card grid. The page keeps the filter UI; this component only
 * renders the given projects and their expandable detail.
 */
export function ProjectCards({
  projects,
  expandedSlug = null,
  onExpand,
}: ProjectCardsProps) {
  return (
    <div className="mt-8 grid gap-6 sm:grid-cols-2">
      {projects.map((project) => {
        const isOpen = expandedSlug === project.slug;

        return (
          <div key={project.slug} className="flex flex-col gap-3">
            <ProjectCard
              title={project.title}
              description={project.description}
              tags={project.tags}
            />
            {onExpand ? (
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onExpand(isOpen ? null : project.slug)}
                className="self-start text-sm font-medium text-primary hover:underline"
              >
                Xem chi tiết {project.title}
              </button>
            ) : null}
            {isOpen ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {project.body}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
