import type { Metadata } from "next";
import Link from "next/link";

import { listProblemCategories, listPublicEvents, listPublicProblems } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { ProblemCard } from "@/components/site/ProblemCard";
import { EmptyState, cx } from "@/components/ui";

export const metadata: Metadata = {
  title: "Problem Statements",
  description:
    "Released problem statements across the TRIALATHON coding, cybersecurity and build rounds.",
};

type Filters = { event?: string; category?: string; difficulty?: string; status?: string };

/** Builds a URL that toggles one filter while preserving the others. */
function filterHref(current: Filters, key: keyof Filters, value: string): string {
  const next: Filters = { ...current };
  if (next[key] === value || value === "") delete next[key];
  else next[key] = value;

  const query = new URLSearchParams(
    Object.entries(next).filter(([, v]) => Boolean(v)) as [string, string][],
  ).toString();
  return query ? `/problems?${query}` : "/problems";
}

function FilterRow({
  label,
  options,
  current,
  filterKey,
}: {
  label: string;
  options: Array<{ value: string; label: string }>;
  current: Filters;
  filterKey: keyof Filters;
}) {
  const active = current[filterKey];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-ink-faint w-20 shrink-0">
        {label}
      </span>
      <Link
        href={filterHref(current, filterKey, "")}
        className={cx(
          "px-2.5 py-1.5 rounded-[3px] border text-[0.75rem] transition-colors",
          !active
            ? "border-accent/45 bg-accent/10 text-accent"
            : "border-line text-ink-dim hover:border-line-strong hover:text-ink",
        )}
      >
        All
      </Link>
      {options.map((option) => (
        <Link
          key={option.value}
          href={filterHref(current, filterKey, option.value)}
          aria-pressed={active === option.value}
          className={cx(
            "px-2.5 py-1.5 rounded-[3px] border text-[0.75rem] transition-colors",
            active === option.value
              ? "border-accent/45 bg-accent/10 text-accent"
              : "border-line text-ink-dim hover:border-line-strong hover:text-ink",
          )}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}

export default async function ProblemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const single = (key: string): string | undefined => {
    const value = params[key];
    return typeof value === "string" && value.length > 0 ? value : undefined;
  };

  const filters: Filters = {
    event: single("event"),
    category: single("category"),
    difficulty: single("difficulty"),
    status: single("status"),
  };

  const [problems, events, categories, allProblems] = await Promise.all([
    listPublicProblems(filters),
    listPublicEvents(),
    listProblemCategories(),
    listPublicProblems(),
  ]);
  const total = allProblems.length;

  return (
    <>
      <PageHeader
        eyebrow="Problem statements"
        title="Problems"
        description="Statements unlock in stages. Anything not yet released stays hidden until the organisers publish it."
      />

      <PageBody>
        <div className="space-y-3 pb-6 mb-8 border-b border-line">
          <FilterRow
            label="Part"
            filterKey="event"
            current={filters}
            options={events.map((event) => ({
              value: event.slug,
              label: `Part ${event.part_number}`,
            }))}
          />
          {categories.length > 0 ? (
            <FilterRow
              label="Category"
              filterKey="category"
              current={filters}
              options={categories.map((category) => ({ value: category, label: category }))}
            />
          ) : null}
          <FilterRow
            label="Difficulty"
            filterKey="difficulty"
            current={filters}
            options={[
              { value: "easy", label: "Easy" },
              { value: "medium", label: "Medium" },
              { value: "hard", label: "Hard" },
              { value: "expert", label: "Expert" },
            ]}
          />
          <FilterRow
            label="Status"
            filterKey="status"
            current={filters}
            options={[
              { value: "upcoming", label: "Upcoming" },
              { value: "active", label: "Active" },
              { value: "closed", label: "Closed" },
            ]}
          />
        </div>

        <p className="font-mono text-[0.6875rem] text-ink-faint mb-6">
          Showing {problems.length} of {total} released problem{total === 1 ? "" : "s"}
        </p>

        {problems.length === 0 ? (
          <EmptyState
            title={total === 0 ? "No problems have been released." : "No problems match these filters."}
            description={
              total === 0
                ? "Check back when the next round opens."
                : "Try clearing a filter to widen the search."
            }
            action={
              total > 0 ? (
                <Link href="/problems" className="text-sm text-accent hover:underline underline-offset-4">
                  Clear all filters
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {problems.map((problem) => (
              <ProblemCard key={problem.id} problem={problem} />
            ))}
          </div>
        )}
      </PageBody>
    </>
  );
}
