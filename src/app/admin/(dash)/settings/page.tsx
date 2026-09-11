import { getSettingsMap, SETTING_LABELS } from "@/lib/config";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { Panel } from "@/components/ui";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const values = await getSettingsMap();

  return (
    <>
      <AdminPageHeader
        title="Settings"
        description="Central configuration for the whole site. Components read these values instead of hardcoding them."
      />

      <Panel className="p-4 mb-5 max-w-3xl border-warn/30 bg-warn/[0.04]">
        <p className="text-[0.8125rem] text-ink-dim">
          The seeded values are marked <span className="font-mono text-warn">DEMO</span> — replace
          them before going live. Admin credentials are not stored here; they live in the{" "}
          <span className="font-mono">admins</span> table as scrypt hashes.
        </p>
      </Panel>

      <SettingsForm values={values} labels={SETTING_LABELS} />
    </>
  );
}
