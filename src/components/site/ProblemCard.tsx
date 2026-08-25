import Link from "next/link";
import { CalendarClock, Download, Timer } from "lucide-react";

import { StatusBadge, Chip, cx } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { partAccent } from "./EventCard";
import type { ProblemRow } from "@/lib/types";

export function ProblemCard({ problem }: { problem: ProblemRow }) {
  const accent = partAccent(problem.event_part ?? 1);

  return (
    <article className="group flex flex-col border border-line bg-panel rounded-[4px] p-5 transition-colors hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <Chip className={cx("font-semibold", accent.text)}>{problem.problem_code}</Chip>
        <div className="flex items-center gap-2">
          <StatusBadge status={problem.difficulty} />
          <StatusBadge status={problem.status} />
        </div>
      </div>

      <h3 className="mt-3.5 text-base font-semibold leading-snug">{problem.title}</h3>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] text-ink-faint font-mono">
        <span>{problem.category}</span>
        {problem.event_slug ? (
          <>
            <span aria-hidden="true">·</span>
            <Link href={`/events/${problem.event_slug}`} className="hover:text-accent transition-colors">
              {problem.event_name}
            </Link>
          </>
        ) : null}
        <span aria-hidden="true">·</span>
        <span>{problem.max_points} pts</span>
      </div>

      {problem.description ? (
        <p className="mt-3 text-sm text-ink-dim leading-relaxed line-clamp-4">
          {problem.description}
        </p>
      ) : null}

      {problem.submission_requirements ? (
        <div className="mt-4 border-l-2 border-line pl-3">
          <p className="font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-ink-faint">
            Submission
          </p>
          <p className="mt-1 text-[0.8125rem] text-ink-dim leading-relaxed">
            {problem.submission_requirements}
          </p>
        </div>
      ) : null}

      <dl className="mt-4 pt-4 border-t border-line grid gap-2 text-[0.75rem]">
        <div className="flex items-center gap-2 text-ink-dim">
          <CalendarClock className="size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
          <dt className="sr-only">Released</dt>
          <dd>Released {formatDateTime(problem.release_date)}</dd>
        </div>
        <div className="flex items-center gap-2 text-ink-dim">
          <Timer className="size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
          <dt className="sr-only">Deadline</dt>
          <dd>Due {formatDateTime(problem.deadline)}</dd>
        </div>
      </dl>

      {problem.file_url ? (
        <a
          href={problem.file_url}
          className="mt-4 inline-flex items-center justify-center gap-2 h-9 px-3 border border-line-strong rounded-[3px] text-[0.8125rem] text-ink hover:border-accent hover:text-accent transition-colors"
          download
        >
          <Download className="size-3.5" aria-hidden="true" />
          {problem.file_name ? `Download ${problem.file_name}` : "Download problem statement"}
        </a>
      ) : (
        <p className="mt-4 font-mono text-[0.6875rem] text-ink-faint">
          No attachment — full statement above.
        </p>
      )}
    </article>
  );
}
