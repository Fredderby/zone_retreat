import { ReportClient } from "@/components/features/reports/report-client";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Report — December 2026 Retreat" };

export default async function ReportsPage() {
  let allowed = false;
  try { await requirePermission("reports:read"); allowed = true; } catch { /* render denied below */ }
  if (!allowed) return <p className="p-6 text-sm">You do not have permission to view reports.</p>;
  return <ReportClient />;
}
