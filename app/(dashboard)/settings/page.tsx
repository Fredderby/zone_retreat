import { BackupSettings } from "@/components/features/backups/backup-settings";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Settings — December 2026 Retreat" };

export default async function SettingsPage() {
  let allowed = false;
  try { await requirePermission("settings:write"); allowed = true; } catch { /* render denied below */ }
  if (!allowed) return <p className="p-6 text-sm">Only authorised administrators can access settings.</p>;
  return <BackupSettings />;
}
