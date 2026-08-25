import { Award, Medal, Sparkles, Trophy } from "lucide-react";

import { cx } from "@/components/ui";
import type { PrizeRow } from "@/lib/types";

const ICONS = {
  overall: Trophy,
  part: Medal,
  special: Sparkles,
  certificate: Award,
} as const;

export function PrizeCard({ prize }: { prize: PrizeRow }) {
  const Icon = ICONS[prize.category] ?? Sparkles;
  const headline = prize.category === "overall";

  return (
    <article
      className={cx(
        "relative flex flex-col border rounded-[4px] p-5 sm:p-6 transition-all duration-300",
        headline
          ? "border-accent/35 bg-gradient-to-b from-accent/[0.07] to-transparent md:col-span-2"
          : "border-line bg-panel hover:border-line-strong",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cx(
            "inline-flex size-9 items-center justify-center rounded-[3px] border",
            headline ? "border-accent/40 text-accent bg-accent/10" : "border-line text-ink-dim bg-elevated",
          )}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>
        {prize.subtitle ? (
          <span className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
            {prize.subtitle}
          </span>
        ) : null}
      </div>

      <h3
        className={cx(
          "mt-4 font-bold tracking-tight",
          headline ? "text-xl sm:text-2xl" : "text-base",
        )}
      >
        {prize.title}
      </h3>

      {prize.description ? (
        <p className="mt-2 text-sm text-ink-dim leading-relaxed">{prize.description}</p>
      ) : null}

      {prize.value ? (
        <p
          className={cx(
            "mt-4 pt-4 border-t font-mono text-sm",
            headline ? "border-accent/20 text-accent" : "border-line text-ink",
          )}
        >
          {prize.value}
        </p>
      ) : null}
    </article>
  );
}
