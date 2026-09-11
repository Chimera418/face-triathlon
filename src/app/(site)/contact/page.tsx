import type { Metadata } from "next";

import { getSiteConfig } from "@/lib/config";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { ContactPanel } from "@/components/site/ContactPanel";

export const metadata: Metadata = {
  title: "Contact",
  description: "Reach the TRIALATHON organising team and join the community channels.",
};

export default async function ContactPage() {
  const config = await getSiteConfig();

  return (
    <>
      <PageHeader
        eyebrow="Get in touch"
        title="Contact"
        description={`Questions about registration, scoring or the schedule? The ${config.club} organising team can help.`}
      />
      <PageBody>
        <ContactPanel config={config} />
      </PageBody>
    </>
  );
}
