"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2 } from "lucide-react";

import { Button, Field, Input, Panel, Textarea } from "@/components/ui";

const GROUPS: Array<{ title: string; hint?: string; keys: string[] }> = [
  {
    title: "Identity",
    keys: ["site.name", "site.tagline", "site.description"],
  },
  {
    title: "Event",
    hint: "These drive the hero dates and the contact panel.",
    keys: ["event.start_date", "event.end_date", "event.venue", "event.mode", "event.organizer"],
  },
  {
    title: "Contact",
    hint: "The organising team accepts a JSON array of { name, role, email, phone }.",
    keys: ["contact.email", "contact.club", "contact.team"],
  },
  {
    title: "Community links",
    hint: "Leave a field blank to hide it. The site never invents URLs.",
    keys: [
      "social.instagram",
      "social.discord",
      "social.whatsapp",
      "social.linkedin",
      "social.github",
      "social.x",
    ],
  },
  {
    title: "Controls",
    hint: "The master switch closes registration for every event at once.",
    keys: ["registration.enabled"],
  },
];

const MULTILINE = new Set(["site.description", "contact.team"]);

export function SettingsForm({
  values,
  labels,
}: {
  values: Record<string, string>;
  labels: Record<string, string>;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Record<string, string>>(values);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entries: Object.entries(form).map(([key, value]) => ({ key, value })),
        }),
      });

      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setError(result.error ?? "Could not save settings.");
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 max-w-3xl">
      {GROUPS.map((group) => (
        <Panel key={group.title} className="p-5">
          <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
            {group.title}
          </h2>
          {group.hint ? <p className="mt-1.5 text-[0.75rem] text-ink-faint">{group.hint}</p> : null}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {group.keys.map((key) => (
              <Field
                key={key}
                label={labels[key] ?? key}
                htmlFor={`setting-${key}`}
                className={MULTILINE.has(key) ? "sm:col-span-2" : undefined}
              >
                {MULTILINE.has(key) ? (
                  <Textarea
                    id={`setting-${key}`}
                    value={form[key] ?? ""}
                    onChange={(e) => setForm((current) => ({ ...current, [key]: e.target.value }))}
                    rows={key === "contact.team" ? 6 : 3}
                    className={key === "contact.team" ? "font-mono text-[0.8125rem]" : undefined}
                  />
                ) : (
                  <Input
                    id={`setting-${key}`}
                    value={form[key] ?? ""}
                    onChange={(e) => setForm((current) => ({ ...current, [key]: e.target.value }))}
                  />
                )}
              </Field>
            ))}
          </div>
        </Panel>
      ))}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-danger/40 bg-danger/5 rounded-[3px] p-3"
        >
          <AlertCircle className="size-3.5 text-danger shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[0.8125rem] text-danger">{error}</p>
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : (
            "Save settings"
          )}
        </Button>
        {saved ? (
          <span className="inline-flex items-center gap-1.5 text-[0.8125rem] text-accent" role="status">
            <Check className="size-3.5" aria-hidden="true" />
            Saved — the public site now reflects these values.
          </span>
        ) : null}
      </div>
    </form>
  );
}
