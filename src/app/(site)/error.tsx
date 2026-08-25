"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

import { Button, LinkButton } from "@/components/ui";

/** Route-level error boundary for the public site. */
export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[site]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <AlertTriangle className="size-8 mx-auto text-danger" aria-hidden="true" />
      <h1 className="mt-5 text-2xl font-bold tracking-tight">Something went wrong</h1>
      <p className="mt-3 text-ink-dim">
        This page could not be loaded. Retrying often clears it — if not, the data may still be
        being set up.
      </p>
      {error.digest ? (
        <p className="mt-3 font-mono text-[0.6875rem] text-ink-faint">Reference: {error.digest}</p>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <LinkButton href="/" variant="outline">
          Back to home
        </LinkButton>
      </div>
    </div>
  );
}
