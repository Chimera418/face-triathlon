import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sign in" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Already signed in? Skip the form.
  const session = await getAdminSession();
  if (session) redirect("/admin");

  const params = await searchParams;
  const raw = typeof params.next === "string" ? params.next : "/admin";
  // Only allow same-site relative paths — never an attacker-supplied absolute URL.
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/admin";

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 grid-bg opacity-40" aria-hidden="true" />
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 size-[30rem] rounded-full blur-[120px] opacity-[0.1] bg-accent"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-sm">
        <div className="flex items-center gap-2.5 justify-center">
          <span className="flex items-end gap-[3px]" aria-hidden="true">
            <span className="w-[3px] h-2.5 bg-part1" />
            <span className="w-[3px] h-3.5 bg-part2" />
            <span className="w-[3px] h-4.5 bg-accent" />
          </span>
          <span className="font-display font-bold tracking-[-0.03em] text-lg">TRIALATHON</span>
        </div>

        <h1 className="mt-6 text-center text-xl font-bold tracking-tight">Organiser sign in</h1>
        <p className="mt-2 text-center text-sm text-ink-dim">
          This area is restricted to event organisers.
        </p>

        <div className="mt-7 border border-line bg-panel rounded-[4px] p-6">
          <LoginForm next={next} />
        </div>

        <p className="mt-5 text-center font-mono text-[0.625rem] text-ink-faint">
          Sessions expire after 8 hours.
        </p>
      </div>
    </div>
  );
}
