import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cacheLife } from "next/cache";
import { Button } from "@thaipham-coder/ui/components/button";
import { getAllPosts, getPostBySlug } from "@/lib/posts";

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

async function getPost(slug: string) {
  "use cache";
  cacheLife("hours");
  return getPostBySlug(slug) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) {
    return { title: "Không tìm thấy bài viết" };
  }

  return { title: post.title, description: post.excerpt };
}

function renderBlock(block: unknown, index: number) {
  if (typeof block === "string") {
    return <p key={index}>{block}</p>;
  }

  if (
    block &&
    typeof block === "object" &&
    "text" in block &&
    typeof block.text === "string"
  ) {
    return <p key={index}>{block.text}</p>;
  }

  return null;
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) {
    notFound();
  }

  const publishedAt = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : null;
  const blocks = post.blocks.map(renderBlock).filter(Boolean);

  return (
    <article className="flex flex-col gap-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">
        Blog
      </p>
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
        {post.title}
      </h1>
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        {publishedAt ? (
          <time dateTime={post.publishedAt ?? undefined}>{publishedAt}</time>
        ) : null}
        {post.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
          >
            {tag}
          </span>
        ))}
      </div>
      <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
        {post.excerpt}
      </p>
      {blocks.length > 0 ? (
        <div className="flex max-w-2xl flex-col gap-4 text-base leading-relaxed text-foreground">
          {blocks}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button render={<Link href="/blog" />} nativeButton={false}>Tất cả bài viết</Button>
        <Button render={<Link href="/" />} nativeButton={false} variant="ghost">
          Về trang chủ
        </Button>
      </div>
    </article>
  );
}
