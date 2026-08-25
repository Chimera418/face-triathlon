"use client";

import { useEffect, useState } from "react";

/**
 * Live countdown to the next milestone.
 *
 * The target comes from the timeline table, so it is never hardcoded. The first
 * paint renders placeholders and the real values appear after mount, which keeps
 * server and client HTML identical (no hydration mismatch from `Date.now()`).
 */

interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

function remainingUntil(target: number): Remaining {
  const diff = target - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };

  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    done: false,
  };
}

const UNITS = ["Days", "Hours", "Minutes", "Seconds"] as const;

export function Countdown({
  targetIso,
  label,
  onComplete,
}: {
  targetIso: string;
  label: string;
  onComplete?: () => void;
}) {
  const target = Date.parse(targetIso);
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    if (!Number.isFinite(target)) return;

    setRemaining(remainingUntil(target));
    const timer = setInterval(() => {
      const next = remainingUntil(target);
      setRemaining(next);
      // Reaching zero stops the tick; the parent decides what to show next.
      if (next.done) {
        clearInterval(timer);
        onComplete?.();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [target, onComplete]);

  if (!Number.isFinite(target)) return null;

  const values = remaining
    ? [remaining.days, remaining.hours, remaining.minutes, remaining.seconds]
    : null;

  if (remaining?.done) {
    return (
      <div className="inline-flex items-center gap-2.5 border border-accent/40 bg-accent/8 px-4 py-3 rounded-[4px]">
        <span className="size-2 rounded-full bg-accent animate-pulse-dot" aria-hidden="true" />
        <span className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
          {label} is underway
        </span>
      </div>
    );
  }

  return (
    <div>
      <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint mb-3">
        Next up · {label}
      </p>

      <div
        className="flex gap-2 sm:gap-3"
        role="timer"
        aria-live="off"
        aria-label={
          values
            ? `${values[0]} days, ${values[1]} hours, ${values[2]} minutes, ${values[3]} seconds until ${label}`
            : `Counting down to ${label}`
        }
      >
        {UNITS.map((unit, index) => (
          <div
            key={unit}
            className="flex-1 min-w-16 border border-line bg-panel/70 backdrop-blur-sm rounded-[4px] px-2 py-3 text-center"
          >
            <div className="font-mono text-xl sm:text-3xl font-semibold tabular-nums text-ink">
              {values ? String(values[index]).padStart(2, "0") : "––"}
            </div>
            <div className="mt-1 font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-ink-faint">
              {unit}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
