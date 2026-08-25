import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";

import "./globals.css";

/* Self-hosted at build time — no runtime request to a font CDN. */
const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "TRIALATHON — Three stages. One ultimate challenge.",
    template: "%s · TRIALATHON",
  },
  description:
    "A three-part technical competition: competitive coding, a cybersecurity hackathon, and a build round. Register, compete and track the live leaderboard.",
  keywords: [
    "TRIALATHON",
    "coding competition",
    "cybersecurity hackathon",
    "CTF",
    "hackathon",
    "technical competition",
    "FACE Club",
  ],
  openGraph: {
    type: "website",
    siteName: "TRIALATHON",
    title: "TRIALATHON — Three stages. One ultimate challenge.",
    description:
      "Solve. Break. Build. A three-part technical competition with a live leaderboard.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "TRIALATHON — Three stages. One ultimate challenge.",
    description: "Solve. Break. Build. A three-part technical competition.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#08090d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
