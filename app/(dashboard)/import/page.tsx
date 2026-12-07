import { redirect } from "next/navigation";
import { ImportWizard } from "@/components/features/import/import-wizard";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Import registrations — December 2026 Retreat" };

export default async function ImportPage() {
  let allowed = false;
  try { await requirePermission("import:write"); allowed = true; } catch { /* redirect below */ }
  if (!allowed) redirect("/dashboard");
  return <ImportWizard />;
}
