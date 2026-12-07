import { BackupList } from "@/components/features/backups/backup-list";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Backup & Restore — December 2026 Retreat" };

export default async function BackupsPage() {
  let allowed = false;
  try { await requirePermission("backups:read"); allowed = true; } catch { /* render denied below */ }
  if (!allowed) return <p className="p-6 text-sm">Only authorised administrators can access backups.</p>;
  return <BackupList />;
}
