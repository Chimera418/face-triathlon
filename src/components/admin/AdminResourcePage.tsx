import { getSelectContext, listResourceRows } from "@/lib/admin/context";
import { ADMIN_CONFIGS } from "./configs";
import { AdminPageHeader } from "./AdminPageHeader";
import { ResourceManager } from "./ResourceManager";

/**
 * Renders a complete CRUD screen for any registered resource. Each admin route
 * is then a three-line file naming the resource it manages.
 */
export function AdminResourcePage({ resource }: { resource: string }) {
  const config = ADMIN_CONFIGS[resource];
  if (!config) return null;

  return (
    <>
      <AdminPageHeader title={config.title} description={config.description} />
      <ResourceManager
        resource={resource}
        rows={listResourceRows(resource)}
        context={getSelectContext()}
      />
    </>
  );
}
