import { Button, ProjectCard, SectionHeading } from "@hongthaidotdev/ui";
import packages from "../../../../config/packages.json";
import { SkillDemo } from "../components/SkillDemo";
import { profile } from "../data/profile";

const REPO_URL = "https://github.com/thaipham-coder/portfolio";

const demos = [
  {
    label: "UI kit",
    command: `pnpm dlx ${packages.scope}/${packages.names.ui} demo`,
    packageSlug: packages.names.ui,
  },
  {
    label: "Blog pipeline",
    command: `pnpm dlx ${packages.scope}/${packages.names.blog} init`,
    packageSlug: packages.names.blog,
  },
  {
    label: "Scheduling",
    command: `pnpm dlx ${packages.scope}/${packages.names.scheduling} demo`,
    packageSlug: packages.names.scheduling,
  },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-20 py-16">
      <section className="flex flex-col gap-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
          {profile.role}
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          {profile.name}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-slate-600">
          {profile.bio}
        </p>
        <p className="text-sm text-slate-500">
          {profile.location} · {profile.timezone}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button href="/experience">Kinh nghiệm</Button>
          <Button href="/book" variant="ghost">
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

      <section>
        <SectionHeading
          eyebrow="Chạy thử"
          title="Ba package, ba lệnh chạy thử"
          description="Mỗi package đều có CLI demo: chạy lệnh để scaffold một ví dụ tối thiểu ngay trong máy bạn."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {demos.map((demo) => (
            <SkillDemo
              key={demo.packageSlug}
              label={demo.label}
              command={demo.command}
              sourceHref={`${REPO_URL}/tree/main/portfolio/packages/${demo.packageSlug}`}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
