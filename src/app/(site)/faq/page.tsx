import type { Metadata } from "next";

import { listPublicFaqs } from "@/lib/data";
import { getSiteConfig } from "@/lib/config";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { FAQAccordion } from "@/components/site/FAQAccordion";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about TRIALATHON eligibility, teams, scoring and submissions.",
};

export default async function FaqPage() {
  const [faqs, config] = await Promise.all([listPublicFaqs(), getSiteConfig()]);

  return (
    <>
      <PageHeader
        eyebrow="Questions"
        title="Frequently asked questions"
        description="If your question is not answered here, get in touch and we will add it."
      />
      <PageBody className="max-w-3xl">
        <FAQAccordion faqs={faqs} />

        {config.contactEmail ? (
          <p className="mt-8 text-sm text-ink-dim">
            Still stuck? Email{" "}
            <a href={`mailto:${config.contactEmail}`} className="text-accent hover:underline underline-offset-4">
              {config.contactEmail}
            </a>
            .
          </p>
        ) : null}
      </PageBody>
    </>
  );
}
