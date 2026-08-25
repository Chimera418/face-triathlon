import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";

/** Shared presentational primitives for the public site and the admin dashboard. */

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/* ---------------------------------------------------------------- buttons -- */

type Variant = "primary" | "outline" | "ghost" | "danger" | "subtle";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-[#05231a] font-semibold hover:bg-[#5ff0c2] shadow-[0_0_0_1px_var(--color-accent),0_8px_30px_-12px_var(--color-accent)]",
  outline: "border border-line-strong text-ink hover:border-accent hover:text-accent bg-transparent",
  ghost: "text-ink-dim hover:text-ink hover:bg-elevated",
  danger: "border border-danger/40 text-danger hover:bg-danger/10",
  subtle: "bg-elevated text-ink border border-line hover:border-line-strong",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-[0.95rem] gap-2.5",
};

const BASE =
  "inline-flex items-center justify-center rounded-[3px] transition-all duration-200 " +
  "disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap active:translate-y-px";

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={cx(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={cx(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}

/* --------------------------------------------------------------- surfaces -- */

export function Panel({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cx("border border-line bg-panel rounded-[4px]", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  action?: ReactNode;
}) {
  return (
    <div
      className={cx(
        "flex flex-col gap-3 md:flex-row md:items-end md:justify-between",
        align === "center" && "md:flex-col md:items-center text-center",
      )}
    >
      <div className={cx("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">{title}</h2>
        {description ? (
          <p className="mt-3 text-ink-dim leading-relaxed text-sm sm:text-base">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- badges -- */

const STATUS_STYLES: Record<string, string> = {
  // events
  draft: "border-line-strong text-ink-faint",
  upcoming: "border-part1/40 text-part1 bg-part1/5",
  registration_open: "border-accent/45 text-accent bg-accent/8",
  registration_closed: "border-warn/40 text-warn bg-warn/5",
  active: "border-accent/45 text-accent bg-accent/8",
  shortlisting: "border-part3/40 text-part3 bg-part3/5",
  completed: "border-line-strong text-ink-dim",
  // problems
  closed: "border-line-strong text-ink-dim",
  // teams
  registered: "border-part1/40 text-part1 bg-part1/5",
  confirmed: "border-accent/45 text-accent bg-accent/8",
  shortlisted: "border-accent/45 text-accent bg-accent/8",
  eliminated: "border-line-strong text-ink-faint",
  withdrawn: "border-line-strong text-ink-faint",
  disqualified: "border-danger/40 text-danger bg-danger/5",
  waitlisted: "border-warn/40 text-warn bg-warn/5",
  rejected: "border-danger/40 text-danger bg-danger/5",
  // difficulty
  easy: "border-accent/40 text-accent bg-accent/5",
  medium: "border-part1/40 text-part1 bg-part1/5",
  hard: "border-part3/40 text-part3 bg-part3/5",
  expert: "border-part2/40 text-part2 bg-part2/5",
  // publish state
  published: "border-accent/45 text-accent bg-accent/8",
  unpublished: "border-line-strong text-ink-faint",
};

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  upcoming: "Upcoming",
  registration_open: "Registration Open",
  registration_closed: "Registration Closed",
  active: "Active",
  shortlisting: "Shortlisting",
  completed: "Completed",
  closed: "Closed",
  registered: "Registered",
  confirmed: "Confirmed",
  shortlisted: "Shortlisted",
  eliminated: "Eliminated",
  withdrawn: "Withdrawn",
  disqualified: "Disqualified",
  waitlisted: "Waitlisted",
  rejected: "Rejected",
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
  published: "Published",
  unpublished: "Draft",
};

export function StatusBadge({
  status,
  label,
  dot = false,
  className,
}: {
  status: string;
  label?: string;
  dot?: boolean;
  className?: string;
}) {
  const live = status === "active" || status === "registration_open";
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 border px-2 py-1 rounded-[3px]",
        "font-mono text-[0.625rem] uppercase tracking-[0.14em] leading-none",
        STATUS_STYLES[status] ?? "border-line-strong text-ink-dim",
        className,
      )}
    >
      {dot || live ? (
        <span
          aria-hidden="true"
          className={cx("size-1.5 rounded-full bg-current", live && "animate-pulse-dot")}
        />
      ) : null}
      {label ?? STATUS_LABELS[status] ?? status}
    </span>
  );
}

/** Small monospace metadata chip. */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 border border-line bg-elevated px-2 py-1",
        "rounded-[3px] font-mono text-[0.6875rem] text-ink-dim",
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ----------------------------------------------------------------- states -- */

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "flex flex-col items-center justify-center text-center gap-3",
        "border border-dashed border-line rounded-[4px] px-6 py-14",
        className,
      )}
    >
      <span className="text-ink-faint" aria-hidden="true">
        {icon ?? <Inbox className="size-6" />}
      </span>
      <p className="font-medium text-ink">{title}</p>
      {description ? <p className="text-sm text-ink-dim max-w-sm">{description}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cx(
        "flex flex-col items-center justify-center text-center gap-3",
        "border border-danger/30 bg-danger/5 rounded-[4px] px-6 py-12",
        className,
      )}
    >
      <AlertTriangle className="size-6 text-danger" aria-hidden="true" />
      <p className="font-medium text-ink">{title}</p>
      {description ? <p className="text-sm text-ink-dim max-w-sm">{description}</p> : null}
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx("relative overflow-hidden bg-elevated rounded-[3px]", className)}
    >
      <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-sweep" />
    </div>
  );
}

/** Table skeleton used while a dynamic table loads. */
export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-px" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex gap-3 px-4 py-3.5 bg-panel">
          {Array.from({ length: cols }).map((_, colIndex) => (
            <Skeleton
              key={colIndex}
              className={cx("h-4", colIndex === 1 ? "flex-[3]" : "flex-1")}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ forms -- */

export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      className={cx("block text-xs font-medium text-ink-dim mb-1.5 tracking-wide", className)}
      {...props}
    />
  );
}

const CONTROL =
  "w-full bg-surface border border-line rounded-[3px] px-3 text-sm text-ink " +
  "placeholder:text-ink-faint transition-colors " +
  "hover:border-line-strong focus:border-accent focus:outline-none " +
  "focus:ring-1 focus:ring-accent disabled:opacity-50 " +
  "aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(CONTROL, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(CONTROL, "py-2.5 min-h-24 resize-y", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cx(CONTROL, "h-10 appearance-none bg-no-repeat pr-8 cursor-pointer", className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236d7689' d='M6 8L2 4h8z'/%3E%3C/svg%3E\")",
        backgroundPosition: "right 0.65rem center",
      }}
      {...props}
    />
  );
}

/** Label + control + error message, wired up for screen readers. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="text-danger ml-0.5" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {hint && !error ? <p className="mt-1 text-[0.6875rem] text-ink-faint">{hint}</p> : null}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1 text-[0.6875rem] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ table -- */

/**
 * Wraps a table so wide content scrolls inside its own box instead of forcing
 * the whole page to scroll sideways on mobile.
 */
export function TableWrap({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cx("overflow-x-auto border border-line rounded-[4px] bg-panel", className)}
      tabIndex={0}
      role="region"
      aria-label="Scrollable table"
    >
      {children}
    </div>
  );
}

export const TH = ({ className, ...props }: ComponentProps<"th">) => (
  <th
    className={cx(
      "text-left font-mono text-[0.625rem] uppercase tracking-[0.14em] text-ink-faint",
      "px-4 py-3 border-b border-line whitespace-nowrap",
      className,
    )}
    {...props}
  />
);

export const TD = ({ className, ...props }: ComponentProps<"td">) => (
  <td className={cx("px-4 py-3 text-sm border-b border-line/60", className)} {...props} />
);
