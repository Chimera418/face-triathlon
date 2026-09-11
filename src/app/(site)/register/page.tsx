import type { Metadata } from "next";

import { listPublicEvents } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { RegistrationForm } from "@/components/site/RegistrationForm";
import { StatusBadge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Register",
  description:
    "Register your team for TRIALATHON — the three-part coding, cybersecurity and build competition.",
};

export default async function RegisterPage() {
  const events = await listPublicEvents();
  const open = events.filter((event) => event.registrationOpen);

  return (
    <>
      <PageHeader
        eyebrow="Registration"
        title="Register your team"
        description="Pick the part you are entering, name your team and add every member. You will get a registration ID immediately."
      >
        <div className="flex flex-wrap gap-2">
          {events.map((event) => (
            <span key={event.id} className="inline-flex items-center gap-2">
              <StatusBadge
                status={event.registrationOpen ? "registration_open" : event.status}
                label={`Part ${event.part_number}: ${event.registrationOpen ? "Open" : "Closed"}`}
              />
            </span>
          ))}
        </div>
      </PageHeader>

      <PageBody className="max-w-3xl">
        <RegistrationForm events={open} />
      </PageBody>
    </>
  );
}
