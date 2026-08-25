import { Pin } from "lucide-react";

import { cx } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { AnnouncementRow } from "@/lib/types";

const CATEGORY_STYLES: Record<string, string> = {
  general: "text-ink-dim border-line-strong",
  registration: "text-accent border-accent/40",
  problem: "text-part1 border-part1/40",
  shortlist: "text-part3 border-part3/40",
  schedule: "text-part1 border-part1/40",
  result: "text-part2 border-part2/40",
  important: "text-danger border-danger/40",
};

export function AnnouncementCard({
  announcement,
  compact = false,
}: {
  announcement: AnnouncementRow;
  compact?: boolean;
}) {
  const date = announcement.published_at ?? announcement.created_at;

  return (
    <article
      className={cx(
        "border border-line bg-panel rounded-[4px] p-5 transition-colors hover:border-line-strong",
        announcement.pinned === 1 && "border-accent/25 bg-accent/[0.03]",
      )}
    >
      <div className="flex items-center gap-2.5 flex-wrap">
        <span
          className={cx(
            "font-mono text-[0.5625rem] uppercase tracking-[0.16em] border px-2 py-1 rounded-[3px]",
            CATEGORY_STYLES[announcement.category] ?? CATEGORY_STYLES.general,
          )}
        >
          {announcement.category}
        </span>
        {announcement.pinned === 1 ? (
          <span className="inline-flex items-center gap-1 font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-accent">
            <Pin className="size-2.5" aria-hidden="true" />
            Pinned
          </span>
        ) : null}
        <time
          dateTime={date}
          className="ml-auto font-mono text-[0.6875rem] text-ink-faint"
        >
          {formatDate(date)}
        </time>
      </div>

      <h3 className="mt-3 font-semibold leading-snug">{announcement.title}</h3>
      <p
        className={cx(
          "mt-2 text-sm text-ink-dim leading-relaxed whitespace-pre-line",
          compact && "line-clamp-3",
        )}
      >
        {announcement.content}
      </p>
    </article>
  );
}
