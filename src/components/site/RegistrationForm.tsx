"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Plus, Trash2, UserRound } from "lucide-react";

import { Button, Field, Input, Panel, Select, cx } from "@/components/ui";
import { registrationSchema, checkTeamSize } from "@/lib/domain/validation";
import { teamSizeLabel } from "@/lib/format";
import type { EventDto } from "@/lib/types";

interface Member {
  name: string;
  college: string;
  email: string;
  phone: string;
}

const emptyMember = (): Member => ({ name: "", college: "", email: "", phone: "" });

/**
 * Team registration.
 *
 * The same zod schema that guards the API runs here for instant feedback, and
 * team-size bounds come from the selected event rather than being assumed.
 * The server re-validates everything regardless of what this form allows.
 */
export function RegistrationForm({ events }: { events: EventDto[] }) {
  const router = useRouter();

  const openEvents = useMemo(() => events.filter((event) => event.registrationOpen), [events]);
  const [eventSlug, setEventSlug] = useState(openEvents[0]?.slug ?? "");
  const [teamName, setTeamName] = useState("");
  const [members, setMembers] = useState<Member[]>([emptyMember()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selected = openEvents.find((event) => event.slug === eventSlug) ?? null;
  const min = selected?.team_size_min ?? 1;
  const max = selected?.team_size_max ?? 4;

  const setMember = (index: number, patch: Partial<Member>) => {
    setMembers((current) =>
      current.map((member, i) => (i === index ? { ...member, ...patch } : member)),
    );
  };

  const addMember = () => {
    if (members.length >= max) return;
    setMembers((current) => [...current, emptyMember()]);
  };

  const removeMember = (index: number) => {
    if (members.length <= 1) return;
    setMembers((current) => current.filter((_, i) => i !== index));
    setErrors({});
  };

  // Switching events can invalidate the current member count; trim or pad it.
  const onEventChange = (slug: string) => {
    setEventSlug(slug);
    setErrors({});
    const next = openEvents.find((event) => event.slug === slug);
    if (!next) return;

    setMembers((current) => {
      const trimmed = current.slice(0, next.team_size_max);
      while (trimmed.length < next.team_size_min) trimmed.push(emptyMember());
      return trimmed;
    });
  };

  async function onSubmit(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    setFormError(null);

    const payload = { teamName, eventSlug, members };

    const parsed = registrationSchema.safeParse(payload);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".") || "_";
        if (!(path in fields)) fields[path] = issue.message;
      }
      setErrors(fields);
      setFormError("Please fix the highlighted fields.");
      return;
    }

    const sizeError = checkTeamSize(members.length, { teamSizeMin: min, teamSizeMax: max });
    if (sizeError) {
      setFormError(sizeError);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = (await response.json()) as {
        registrationId?: string;
        error?: string;
        fields?: Record<string, string>;
      };

      if (!response.ok) {
        setErrors(result.fields ?? {});
        setFormError(result.error ?? "Registration failed. Please try again.");
        return;
      }

      router.push(`/register/${result.registrationId}`);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (openEvents.length === 0) {
    return (
      <Panel className="p-8 text-center">
        <AlertCircle className="size-6 mx-auto text-ink-faint" aria-hidden="true" />
        <h2 className="mt-3 font-semibold">Registration is currently closed</h2>
        <p className="mt-2 text-sm text-ink-dim max-w-md mx-auto">
          No event is accepting registrations right now. Watch the announcements page — the next
          window is posted there first.
        </p>
      </Panel>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {/* -------------------------------------------------------- team info -- */}
      <Panel className="p-5 sm:p-6">
        <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
          Team information
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Event" htmlFor="eventSlug" required error={errors.eventSlug}>
            <Select
              id="eventSlug"
              name="eventSlug"
              value={eventSlug}
              onChange={(e) => onEventChange(e.target.value)}
              aria-invalid={Boolean(errors.eventSlug)}
            >
              {openEvents.map((event) => (
                <option key={event.slug} value={event.slug}>
                  Part {event.part_number} — {event.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Team name"
            htmlFor="teamName"
            required
            error={errors.teamName}
            hint="Must be unique within this event."
          >
            <Input
              id="teamName"
              name="teamName"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g. Null Pointers"
              maxLength={60}
              autoComplete="off"
              aria-invalid={Boolean(errors.teamName)}
              aria-describedby={errors.teamName ? "teamName-error" : undefined}
            />
          </Field>
        </div>

        {selected ? (
          <p className="mt-4 pt-4 border-t border-line text-[0.8125rem] text-ink-dim">
            <span className="text-ink">{selected.name}</span> requires{" "}
            <span className="text-accent font-mono">{teamSizeLabel(min, max)}</span>
            {selected.eligibility ? ` · ${selected.eligibility}` : null}
          </p>
        ) : null}
      </Panel>

      {/* ----------------------------------------------------- participants -- */}
      <Panel className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
            Participants ({members.length} of {max})
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addMember}
            disabled={members.length >= max}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add member
          </Button>
        </div>

        <div className="mt-5 space-y-5">
          {members.map((member, index) => (
            <fieldset key={index} className="border border-line rounded-[4px] p-4">
              <legend className="flex items-center gap-2 px-2 font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
                <UserRound className="size-3" aria-hidden="true" />
                {index === 0 ? "Team leader" : `Member ${index + 1}`}
              </legend>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Full name"
                  htmlFor={`member-${index}-name`}
                  required
                  error={errors[`members.${index}.name`]}
                >
                  <Input
                    id={`member-${index}-name`}
                    value={member.name}
                    onChange={(e) => setMember(index, { name: e.target.value })}
                    autoComplete="name"
                    aria-invalid={Boolean(errors[`members.${index}.name`])}
                  />
                </Field>

                <Field
                  label="College"
                  htmlFor={`member-${index}-college`}
                  required
                  error={errors[`members.${index}.college`]}
                >
                  <Input
                    id={`member-${index}-college`}
                    value={member.college}
                    onChange={(e) => setMember(index, { college: e.target.value })}
                    autoComplete="organization"
                    aria-invalid={Boolean(errors[`members.${index}.college`])}
                  />
                </Field>

                <Field
                  label="Email"
                  htmlFor={`member-${index}-email`}
                  required
                  error={errors[`members.${index}.email`]}
                >
                  <Input
                    id={`member-${index}-email`}
                    type="email"
                    inputMode="email"
                    value={member.email}
                    onChange={(e) => setMember(index, { email: e.target.value })}
                    autoComplete="email"
                    aria-invalid={Boolean(errors[`members.${index}.email`])}
                  />
                </Field>

                <Field
                  label="Phone number"
                  htmlFor={`member-${index}-phone`}
                  required
                  error={errors[`members.${index}.phone`]}
                >
                  <Input
                    id={`member-${index}-phone`}
                    type="tel"
                    inputMode="tel"
                    value={member.phone}
                    onChange={(e) => setMember(index, { phone: e.target.value })}
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                    aria-invalid={Boolean(errors[`members.${index}.phone`])}
                  />
                </Field>
              </div>

              {members.length > 1 ? (
                <div className="mt-3 flex justify-end">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => removeMember(index)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              ) : null}
            </fieldset>
          ))}
        </div>

        {members.length < min ? (
          <p className="mt-4 text-[0.8125rem] text-warn">
            This event needs at least {min} members — add {min - members.length} more.
          </p>
        ) : null}
      </Panel>

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-danger/40 bg-danger/5 rounded-[4px] p-4"
        >
          <AlertCircle className="size-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-danger">{formError}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Registering…
            </>
          ) : (
            "Complete Registration"
          )}
        </Button>
        <p className={cx("text-[0.75rem] text-ink-faint", submitting && "opacity-60")}>
          Your details are used only to run the competition.
        </p>
      </div>
    </form>
  );
}
