import type { Metadata } from "next";
import { SectionHeading } from "@thaipham-coder/ui/components/SectionHeading";
import { profile } from "../../data/profile";

export const metadata: Metadata = {
  title: "Kinh nghiệm",
  description:
    "Kinh nghiệm làm việc của Phạm Hồng Thái: front-end, vận hành hosting, SEO/hiệu suất và ứng dụng AI/LLM.",
};

export default function ExperiencePage() {
  return (
    <div className="flex flex-col gap-10 py-16">
      <SectionHeading
        eyebrow="Kinh nghiệm"
        title="5 năm làm web, từ front-end đến vận hành"
        description="Từ website doanh nghiệp đến nền tảng thương mại điện tử: xây dựng, tối ưu hiệu suất, vận hành hạ tầng và ứng dụng AI vào quy trình."
      />

      <ol className="flex flex-col gap-6">
        {profile.experiences.map((experience) => (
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
        <p className="mt-2 text-sm text-muted-foreground">{profile.education}</p>
      </section>
    </div>
  );
}
