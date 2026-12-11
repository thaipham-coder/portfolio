export interface ProjectCardProps {
  title: string;
  description: string;
  tags: string[];
  href?: string;
}

export function ProjectCard({ title, description, tags, href }: ProjectCardProps) {
  const titleNode = (
    <h3 className="text-lg font-semibold text-slate-900 transition-colors group-hover:text-emerald-700">
      {title}
    </h3>
  );

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      {href ? (
        <a
          href={href}
          className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          {titleNode}
        </a>
      ) : (
        titleNode
      )}
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li
            key={tag}
            className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
          >
            {tag}
          </li>
        ))}
      </ul>
    </article>
  );
}
