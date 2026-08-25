import type { ReactNode } from "react";

/** Consistent masthead for every inner public page. */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative border-b border-line overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-40" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.035em]">{title}</h1>
        {description ? (
          <p className="mt-4 max-w-2xl text-ink-dim leading-relaxed">{description}</p>
        ) : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </header>
  );
}

/** Standard content wrapper below a PageHeader. */
export function PageBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 ${className ?? ""}`}>
      {children}
    </div>
  );
}
