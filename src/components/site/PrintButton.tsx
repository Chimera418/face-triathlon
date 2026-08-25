"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui";

/** Prints the confirmation slip; the print stylesheet strips the page chrome. */
export function PrintButton() {
  return (
    <Button onClick={() => window.print()} variant="outline">
      <Printer className="size-4" aria-hidden="true" />
      Print / Save as PDF
    </Button>
  );
}
