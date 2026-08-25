import type { Metadata } from "next";

/** Applies to the whole admin area, including the login screen. */
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · TRIALATHON Admin" },
  robots: { index: false, follow: false },
};

export default function AdminAreaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
