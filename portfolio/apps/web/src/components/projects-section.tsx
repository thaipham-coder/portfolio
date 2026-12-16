"use client";

import { Badge } from "@thaipham-coder/ui/components/badge";
import { SectionHeading } from "@thaipham-coder/ui/components/SectionHeading";
import { ProjectCards } from "@/components/presentational/project-cards";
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
  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          eyebrow="Dự án"
          title="Sản phẩm & dự án"
          description="Những dự án tôi đã xây và vận hành, từ nền tảng thương mại điện tử đến ứng dụng AI/LLM nội bộ."
        />
        <Badge variant="outline">Filter: all</Badge>
      </div>
      <ProjectCards
        projects={projects}
        expandedSlug={expandedSlug}
        onExpand={onExpand}
      />
    </section>
  );
}
