import { getSiteConfig } from "@/lib/config";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";

/**
 * Every public page reads live data, so nothing here is prerendered at build
 * time — an admin change is visible on the next request.
 */
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const config = await getSiteConfig();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-accent focus:text-[#05231a] focus:px-4 focus:py-2 focus:rounded-[3px] focus:font-medium"
      >
        Skip to content
      </a>

      <Navbar siteName={config.siteName} />

      <main id="main" className="flex-1">
        {children}
      </main>

      <Footer config={config} />
    </div>
  );
}
