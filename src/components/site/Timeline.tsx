import { Check } from "lucide-react";

import { cx, EmptyState } from "@/components/ui";
import type { TimelineRow } from "@/lib/types";

const DOT_STYLES: Record<string, string> = {
  completed: "border-accent bg-accent text-[#05231a]",
  active: "border-accent bg-accent/15 text-accent",
  upcoming: "border-line-strong bg-surface text-ink-faint",
};

const LABELS: Record<string, string> = {
  completed: "Completed",
  active: "In progress",
  upcoming: "Upcoming",
};

export function Timeline({ stages }: { stages: TimelineRow[] }) {
  if (stages.length === 0) {
    return <EmptyState title="The timeline has not been published yet." />;
  }

  return (
    <ol className="relative">
      {stages.map((stage, index) => {
        const last = index === stages.length - 1;
        const active = stage.status === "active";

        return (
          <li key={stage.id} className="relative flex gap-4 sm:gap-6 pb-8 last:pb-0">
            {/* Connector rail; hidden on the final item. */}
            {!last ? (
              <span
                aria-hidden="true"
                className={cx(
                  "absolute left-[13px] sm:left-[15px] top-8 bottom-0 w-px",
                  stage.status === "completed" ? "bg-accent/35" : "bg-line",
                )}
              />
            ) : null}

            <span
              aria-hidden="true"
              className={cx(
                "relative z-10 shrink-0 mt-0.5 flex size-7 sm:size-8 items-center justify-center rounded-full border-2 transition-colors",
                DOT_STYLES[stage.status] ?? DOT_STYLES.upcoming,
                active && "animate-pulse-dot",
              )}
            >
              {stage.status === "completed" ? (
                <Check className="size-3.5" strokeWidth={3} />
              ) : (
                <span className="font-mono text-[0.625rem] font-semibold">{index + 1}</span>
              )}
            </span>

            <div
              className={cx(
                "flex-1 min-w-0 border rounded-[4px] p-4 transition-colors",
                active ? "border-accent/30 bg-accent/[0.04]" : "border-line bg-panel",
              )}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="font-semibold text-[0.9375rem]">{stage.title}</h3>
                <span
                  className={cx(
                    "font-mono text-[0.5625rem] uppercase tracking-[0.16em]",
                    stage.status === "upcoming" ? "text-ink-faint" : "text-accent",
                  )}
                >
                  {LABELS[stage.status]}
                </span>
              </div>

              {stage.date_label ? (
                <p className="mt-1 font-mono text-[0.6875rem] text-ink-faint">{stage.date_label}</p>
              ) : null}

              {stage.description ? (
                <p className="mt-2 text-sm text-ink-dim leading-relaxed">{stage.description}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
