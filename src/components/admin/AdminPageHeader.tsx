import type { ReactNode } from "react";

/** Consistent heading block for every admin screen. */
export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
      <div className="max-w-2xl">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{title}</h1>
        {description ? <p className="mt-1.5 text-sm text-ink-dim">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
