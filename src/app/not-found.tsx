import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <p className="font-mono text-[0.6875rem] uppercase tracking-[0.2em] text-accent">404</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Page not found</h1>
        <p className="mt-3 text-ink-dim">
          That route does not exist. It may have moved, or the link may be incomplete.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center h-10 px-4 rounded-[3px] bg-accent text-[#05231a] text-sm font-semibold"
          >
            Back to home
          </Link>
          <Link
            href="/events"
            className="inline-flex items-center h-10 px-4 rounded-[3px] border border-line-strong text-sm text-ink-dim hover:text-ink transition-colors"
          >
            Browse events
          </Link>
        </div>
      </div>
    </div>
  );
}
