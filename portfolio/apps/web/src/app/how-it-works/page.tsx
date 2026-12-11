import type { Metadata } from "next";
import { Button, SectionHeading } from "@hongthaidotdev/ui";
import packages from "../../../../../config/packages.json";
import { profile } from "../../data/profile";

const REPO_URL = "https://github.com/thaipham-coder/portfolio";

const commands = [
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

interface Pipeline {
  title: string;
  diagram: string;
  description: string;
  href: string;
  linkLabel: string;
}

const pipelines: Pipeline[] = [
  {
    title: "1. Package & CLI",
    diagram:
      "packages/*/src → tsc build → dist/ → npm @hongthaidotdev/* → pnpm dlx",
    description:
      "Ba package dùng chung (ui, blog, scheduling) là thư viện TypeScript có CLI riêng. Mỗi package build bằng tsc, publish lên npm dưới scope @hongthaidotdev, và chạy thử bằng pnpm dlx mà không cần cài vào project.",
    href: `${REPO_URL}/tree/main/portfolio/packages`,
    linkLabel: "Source các package",
  },
  {
    title: "2. Notion → blog",
    diagram:
      "Notion database → @hongthaidotdev/blog sync → content/blog/*.json → Next.js /blog",
    description:
      "Nội dung được viết trên Notion, đồng bộ về file JSON trong repo bằng package blog. Web đọc nội dung lúc build, và webhook revalidate làm mới trang khi Notion thay đổi.",
    href: `${REPO_URL}/tree/main/portfolio/packages/blog`,
    linkLabel: "Notion sync & blog package",
  },
  {
    title: "3. R2 asset",
    diagram:
      "Ảnh gốc → Cloudflare R2 bucket → CDN cdn.phamhongthai.cv → next/image",
    description:
      "Hình ảnh và file tĩnh nằm trên Cloudflare R2, phục vụ qua CDN riêng; Next.js tối ưu kích thước và cache tại edge trước khi giao cho trình duyệt.",
    href: `${REPO_URL}/blob/main/portfolio/apps/web/next.config.ts`,
    linkLabel: "Cấu hình CDN trong next.config.ts",
  },
  {
    title: "4. CI/CD → Vercel",
    diagram:
      "git push → GitHub Actions (lint + test + build) → Vercel deploy → production",
    description:
      "Mỗi push chạy lint, test và build trên GitHub Actions. Vercel nhận bản build sạch, tạo preview cho từng nhánh và deploy production khi merge.",
    href: REPO_URL,
    linkLabel: "Repository & lịch sử CI",
  },
];

export const metadata: Metadata = {
  title: "Cách hoạt động",
  description:
    "Bốn pipeline của portfolio: package/CLI, Notion → blog, Cloudflare R2 cho asset và CI/CD qua GitHub Actions lên Vercel.",
};

export default function HowItWorksPage() {
  return (
    <div className="flex flex-col gap-12 py-16">
      <SectionHeading
        eyebrow="How it works"
        title="Từ Notion đến Vercel: 4 pipeline của website này"
        description={`${profile.name} xây portfolio này như một monorepo nhỏ: 3 package dùng chung, nội dung từ Notion, asset trên R2 và triển khai tự động qua GitHub Actions lên Vercel.`}
      />

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
          Ba package, ba lệnh chạy thử
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {commands.map((item) => (
            <li
              key={item.packageSlug}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <span className="text-sm font-medium text-slate-900">
                {item.label}
              </span>
              <code className="overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 text-xs text-emerald-200">
                {item.command}
              </code>
              <a
                href={`${REPO_URL}/tree/main/portfolio/packages/${item.packageSlug}`}
                className="text-sm font-medium text-emerald-700 underline-offset-4 hover:underline"
              >
                Source
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
          Bốn pipeline
        </h2>
        <ol className="flex flex-col gap-6">
          {pipelines.map((pipeline) => (
            <li
              key={pipeline.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="text-lg font-semibold text-slate-900">
                {pipeline.title}
              </h3>
              <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-700">
                <code>{pipeline.diagram}</code>
              </pre>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {pipeline.description}
              </p>
              <a
                href={pipeline.href}
                className="mt-3 inline-block text-sm font-medium text-emerald-700 underline-offset-4 hover:underline"
              >
                {pipeline.linkLabel}
              </a>
            </li>
          ))}
        </ol>
      </section>

      <div>
        <Button href={REPO_URL} variant="ghost">
          Xem toàn bộ source trên GitHub
        </Button>
      </div>
    </div>
  );
}
