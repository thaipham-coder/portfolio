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

export function ProjectsSection({ projects }: { projects: Project[] }) {
  const [value, setValue] = useState<string>(ALL_TAGS);

  const tags = [...new Set(projects.flatMap((project) => project.tags))];
  const items = [
    { value: ALL_TAGS, label: "Tất cả" },
    ...tags.map((tag) => ({ value: tag, label: tag })),
  ];
  const visibleProjects =
    value === ALL_TAGS ? projects : projects.filter((project) => project.tags.includes(value));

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
        {visibleProjects.map((project) => (
          <div key={project.slug} className="flex flex-col gap-2">
            <ProjectCard
              title={project.title}
              description={project.description}
              tags={project.tags}
            />
            <code className="text-xs text-muted-foreground">
              /go project {project.slug}
            </code>
          </div>
        ))}
      </div>
    </section>
  );
}
