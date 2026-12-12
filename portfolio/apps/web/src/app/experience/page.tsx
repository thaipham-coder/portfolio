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
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900">
                {experience.company}
              </h2>
              <span className="text-sm text-slate-500">
                {experience.period}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-emerald-700">
              {experience.role}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {experience.description}
            </p>
          </li>
        ))}
      </ol>

      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
          Học vấn
        </h2>
        <p className="mt-2 text-sm text-slate-600">{profile.education}</p>
      </section>
    </div>
  );
}
