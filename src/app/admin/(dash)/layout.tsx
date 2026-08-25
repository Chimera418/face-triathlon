import { requireAdminPage } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export const dynamic = "force-dynamic";

/**
 * The real admin gate.
 *
 * `requireAdminPage` verifies the cookie's HMAC signature and expiry and
 * confirms the admin still exists, redirecting to the login screen otherwise.
 * Knowing the URL is not enough to see anything here.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage();

  return (
    <div className="min-h-screen bg-base">
      <AdminSidebar email={session.email} />
      <div className="lg:pl-60">
        <main className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[100rem] mx-auto">{children}</main>
      </div>
    </div>
  );
}
