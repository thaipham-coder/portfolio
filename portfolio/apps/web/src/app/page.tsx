import { Button } from "@thaipham-coder/ui/components/button";
import { ProjectCard } from "@thaipham-coder/ui/components/ProjectCard";
import { SectionHeading } from "@thaipham-coder/ui/components/SectionHeading";
import { profile } from "../data/profile";

export default function Home() {
  return (
    <div className="flex flex-col gap-20 py-16">
      <section className="flex flex-col gap-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          {profile.role}
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          {profile.name}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {profile.bio}
        </p>
        <p className="text-sm text-muted-foreground">
          {profile.location} · {profile.timezone}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button render={<a href="/experience" />} nativeButton={false}>Kinh nghiệm</Button>
          <Button render={<a href="/book" />} nativeButton={false} variant="ghost">
            Đặt lịch trò chuyện
          </Button>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Dự án"
          title="Sản phẩm & dự án"
          description="Những dự án tôi đã xây và vận hành, từ nền tảng thương mại điện tử đến ứng dụng AI/LLM nội bộ."
        />
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {profile.projects.map((project) => (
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
    </div>
  );
}
