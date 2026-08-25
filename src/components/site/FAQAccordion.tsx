import { Plus } from "lucide-react";
import type { ReactNode } from "react";

import { cx, EmptyState } from "@/components/ui";
import type { FaqRow } from "@/lib/types";

/**
 * Built on native <details>/<summary>: keyboard support, screen-reader
 * semantics and open/close state all come for free, with no JavaScript.
 */
export function AccordionItem({
  summary,
  children,
  defaultOpen = false,
  id,
}: {
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  id?: string;
}) {
  return (
    <details
      id={id}
      open={defaultOpen}
      className="group border-b border-line last:border-b-0 [&[open]_.marker]:rotate-45"
    >
      <summary
        className={cx(
          "flex items-start justify-between gap-4 cursor-pointer list-none py-4 px-1",
          "text-left font-medium hover:text-accent transition-colors",
          "[&::-webkit-details-marker]:hidden",
        )}
      >
        <span className="flex-1">{summary}</span>
        <Plus
          className="marker size-4 shrink-0 mt-0.5 text-ink-faint transition-transform duration-300"
          aria-hidden="true"
        />
      </summary>
      <div className="pb-5 px-1 text-sm text-ink-dim leading-relaxed">{children}</div>
    </details>
  );
}

export function FAQAccordion({ faqs }: { faqs: FaqRow[] }) {
  if (faqs.length === 0) {
    return <EmptyState title="No questions have been published yet." />;
  }

  return (
    <div className="border border-line bg-panel rounded-[4px] px-4 sm:px-5">
      {faqs.map((faq, index) => (
        <AccordionItem key={faq.id} summary={faq.question} defaultOpen={index === 0}>
          <p className="whitespace-pre-line">{faq.answer}</p>
        </AccordionItem>
      ))}
    </div>
  );
}
