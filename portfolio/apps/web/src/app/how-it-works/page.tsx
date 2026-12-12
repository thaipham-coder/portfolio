import type { Metadata } from "next";
import { Button } from "@thaipham-coder/ui/components/button";
import { SectionHeading } from "@thaipham-coder/ui/components/SectionHeading";
import { profile } from "../../data/profile";

const REPO_URL = "https://github.com/thaipham-coder/portfolio";

// Public Notion view: only posts with Status = Published are shown.
const NOTION_PUBLIC_URL =
  "https://app.notion.com/p/43338221278480cc85e3f14ed71df28c?v=43338221278480ab9253000cb2f958c7&source=copy_link";

interface Pipeline {
  title: string;
  diagram: string;
  description: string;
  href: string;
  linkLabel: string;
}

const pipelines: Pipeline[] = [
  {
    title: "1. Workspace code",
    diagram:
      "packages/*/src → tsc build → dist/ → apps/web import trực tiếp",
    description:
      "UI, blog và scheduling được giữ trong các workspace TypeScript riêng. Web import trực tiếp từ source khi build — không cần cài từ registry — nên dễ đọc, dễ sửa và vẫn dùng chung một hệ thống component và logic.",
    href: `${REPO_URL}/tree/main/portfolio/packages`,
    linkLabel: "Source các workspace",
  },
  {
    title: "2. Notion → blog",
    diagram:
      "Notion database → GitHub Actions sync → content/blog/*.json → Next.js /blog",
    description:
      "Nội dung được viết trên Notion, đồng bộ về file JSON trong repo qua GitHub Actions. Web đọc nội dung lúc build, và endpoint revalidate làm mới trang khi Notion thay đổi.",
    href: `${REPO_URL}/tree/main/portfolio/packages/blog`,
    linkLabel: "Notion sync & blog workspace",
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
    "Bốn pipeline của portfolio: workspace code, Notion → blog, Cloudflare R2 cho asset và CI/CD qua GitHub Actions lên Vercel.",
};

export default function HowItWorksPage() {
  return (
    <div className="flex flex-col gap-12 py-16">
      <SectionHeading
        eyebrow="How it works"
        title="Từ Notion đến Vercel: 4 pipeline của website này"
        description={`${profile.name} xây portfolio này như một monorepo nhỏ: source tổ chức theo workspace, nội dung từ Notion, asset trên R2 và triển khai tự động qua GitHub Actions lên Vercel.`}
      />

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

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
          Xem cách quản lý nội dung
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
          Blog được viết và xuất bản trong Notion, sau đó đồng bộ về repo qua GitHub Actions. Bạn có thể mở view công khai (chỉ các bài Published) để thấy cách nội dung được tổ chức.
        </p>
        <a
          href={NOTION_PUBLIC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-emerald-700 underline-offset-4 hover:underline"
        >
          Xem blog trên Notion →
        </a>
      </section>

      <div>
        <Button render={<a href={REPO_URL} />} nativeButton={false} variant="ghost">
          Xem toàn bộ source trên GitHub
        </Button>
      </div>
    </div>
  );
}
