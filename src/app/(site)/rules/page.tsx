import type { Metadata } from "next";

import { listPublicRules } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { AccordionItem } from "@/components/site/FAQAccordion";
import { EmptyState, Panel } from "@/components/ui";

export const metadata: Metadata = {
  title: "Rules & Guidelines",
  description:
    "Eligibility, team formation, competition conduct, submissions, judging and the TRIALATHON code of conduct.",
};

export default async function RulesPage() {
  const sections = await listPublicRules();

  return (
    <>
      <PageHeader
        eyebrow="Read before you compete"
        title="Rules & guidelines"
        description="Everything below applies to all three parts unless a specific round says otherwise."
      />

      <PageBody>
        {sections.length === 0 ? (
          <EmptyState title="Rules have not been published yet." />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-12">
            {/* Jump list — anchors into each section below. */}
            <nav aria-label="Rule sections" className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
                Sections
              </h2>
              <ul className="mt-4 space-y-1.5">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.section}`}
                      className="block text-sm text-ink-dim hover:text-accent transition-colors py-1"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="min-w-0">
              <Panel className="px-4 sm:px-6">
                {sections.map((section, index) => (
                  <AccordionItem
                    key={section.id}
                    id={section.section}
                    defaultOpen={index < 2}
                    summary={<span className="text-base">{section.title}</span>}
                  >
                    <ul className="space-y-2.5">
                      {section.items.map((item, index) => (
                        <li key={`${index}-${item}`} className="flex items-start gap-3">
                          <span
                            aria-hidden="true"
                            className="mt-2 size-1 shrink-0 rounded-full bg-accent"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </AccordionItem>
                ))}
              </Panel>
            </div>
          </div>
        )}
      </PageBody>
    </>
  );
}
