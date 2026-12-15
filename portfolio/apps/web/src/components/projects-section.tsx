"use client";

import { useState } from "react";
import { Badge } from "@thaipham-coder/ui/components/badge";
import { ProjectCard } from "@thaipham-coder/ui/components/ProjectCard";
import { SectionHeading } from "@thaipham-coder/ui/components/SectionHeading";
import {
  ALL_TAGS,
  ProjectFilterAgentControl,
} from "@/agent/primitives/project-filter-control";
import type { Project } from "@/data/profile";

export interface ProjectsSectionProps {
  projects: Project[];
  expandedSlug?: string | null;
  onExpand?: (slug: string | null) => void;
}

export function ProjectsSection({
  projects,
  expandedSlug = null,
  onExpand,
}: ProjectsSectionProps) {
  const [value, setValue] = useState<string>(ALL_TAGS);

  const tags = [...new Set(projects.flatMap((project) => project.tags))];
  const items = [
    { value: ALL_TAGS, label: "Tất cả" },
    ...tags.map((tag) => ({ value: tag, label: tag })),
  ];
  const filteredProjects =
    value === ALL_TAGS ? projects : projects.filter((project) => project.tags.includes(value));
  // Keep the filter intact, but never hide an expanded project behind it.
  const expandedProject =
    expandedSlug === null ? undefined : projects.find((project) => project.slug === expandedSlug);
  const visibleProjects =
    expandedProject && !filteredProjects.some((project) => project.slug === expandedProject.slug)
      ? [...filteredProjects, expandedProject]
      : filteredProjects;

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          eyebrow="Dự án"
          title="Sản phẩm & dự án"
          description="Những dự án tôi đã xây và vận hành, từ nền tảng thương mại điện tử đến ứng dụng AI/LLM nội bộ."
        />
        <ProjectFilterAgentControl
          value={value}
          items={items}
          onValueChange={setValue}
        >
          <Badge variant="outline">Filter: {value}</Badge>
          <span className="sr-only">Type /act filter tag</span>
        </ProjectFilterAgentControl>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {visibleProjects.map((project) => {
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
    </section>
  );
}
