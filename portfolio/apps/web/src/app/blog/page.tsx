import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { SectionHeading } from "@thaipham-coder/ui/components/SectionHeading";
import { getAllPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Bài viết của Phạm Hồng Thái về phát triển web, hiệu suất, hạ tầng và ứng dụng AI/LLM.",
};

function formatDate(value: string | null): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default async function BlogPage() {
  "use cache";
  cacheLife("hours");

  const posts = getAllPosts();

  return (
    <div className="flex flex-col gap-10 py-16">
      <SectionHeading
        eyebrow="Blog"
        title="Ghi chép & bài viết"
        description="Những ghi chú về phát triển web, vận hành hạ tầng và cách tôi dùng AI/LLM trong công việc."
      />

      {posts.length === 0 ? (
        <p className="text-sm text-slate-600">
          Chưa có bài viết nào được xuất bản.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {posts.map((post) => {
            const publishedAt = formatDate(post.publishedAt);

            return (
              <li
                key={post.slug}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="transition-colors hover:text-emerald-700"
                    >
                      {post.title}
                    </Link>
                  </h2>
                  {publishedAt ? (
                    <time
                      dateTime={post.publishedAt ?? undefined}
                      className="text-sm text-slate-500"
                    >
                      {publishedAt}
                    </time>
                  ) : null}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {post.excerpt}
                </p>
                {post.tags.length > 0 ? (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
