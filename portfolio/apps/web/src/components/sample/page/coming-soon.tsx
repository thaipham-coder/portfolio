/** A dashed placeholder for a section that has no content yet. */
export function SampleComingSoon({ label = 'Coming soon' }: { label?: string }) {
  return (
    <div className="grid h-28 place-items-center rounded-xl border border-dashed border-border-strong text-sm text-subtle">
      {label}
    </div>
  );
}
