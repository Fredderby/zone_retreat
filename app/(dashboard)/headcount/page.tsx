import { HeadcountClient } from "@/components/features/headcount/headcount-client";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Headcount — December 2026 Retreat" };

export default async function HeadcountPage() {
  let allowed = false;
  let canWrite = false;
  try { await requirePermission("headcount:read"); allowed = true; } catch { /* denied below */ }
  try { await requirePermission("headcount:write"); canWrite = true; } catch { /* read-only */ }
  if (!allowed) return <p className="p-6 text-sm">You do not have permission to view headcount records.</p>;
  return <HeadcountClient canWrite={canWrite} />;
}
