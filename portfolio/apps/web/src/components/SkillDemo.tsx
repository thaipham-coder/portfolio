export interface SkillDemoProps {
  command: string;
  label: string;
  sourceHref: string;
}

export function SkillDemo({ command, label, sourceHref }: SkillDemoProps) {
  return (
    <div className="flex h-full flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <p className="text-sm font-semibold text-slate-900">{label}</p>
      <code className="overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 font-mono text-sm text-slate-50">
        {command}
      </code>
      <a
        href={sourceHref}
        className="mt-auto text-sm font-medium text-emerald-700 underline-offset-2 hover:underline"
      >
        Source
      </a>
    </div>
  );
}
