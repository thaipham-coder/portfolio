"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@thaipham-coder/ui/components/select";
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
          <Select
            items={items}
            value={value}
            onValueChange={(next) => {
              if (next !== null) setValue(next);
            }}
          >
            <SelectTrigger aria-label="Lọc dự án" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </ProjectFilterAgentControl>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {visibleProjects.map((project) => (
          <ProjectCard
            key={project.slug}
            title={project.title}
            description={project.description}
            tags={project.tags}
            href={`/projects/${project.slug}`}
          />
        ))}
      </div>
    </section>
  );
}
