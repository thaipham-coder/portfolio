import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@thaipham-coder/ui/components/button";
import { profile } from "../../../data/profile";

export function generateStaticParams() {
  return profile.projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = profile.projects.find((item) => item.slug === slug);

  if (!project) {
    return { title: "Không tìm thấy dự án" };
  }

  return { title: project.title, description: project.description };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = profile.projects.find((item) => item.slug === slug);

  if (!project) {
    notFound();
  }

  return (
    <article className="flex flex-col gap-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">
        Dự án
      </p>
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
        {project.title}
      </h1>
      <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
        {project.description}
      </p>
      <ul className="flex flex-wrap gap-2">
        {project.tags.map((tag) => (
          <li
            key={tag}
            className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
          >
            {tag}
          </li>
        ))}
      </ul>
      <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
        {project.body}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button render={<Link href="/" />} nativeButton={false}>Về trang chủ</Button>
        <Button render={<a href="/experience" />} nativeButton={false} variant="ghost">
          Kinh nghiệm
        </Button>
      </div>
    </article>
  );
}
