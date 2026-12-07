import { AnalyticsClient } from "@/components/features/analytics/analytics-client";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Analytics — December 2026 Retreat" };

export default async function AnalyticsPage() {
  let allowed = false;
  try { await requirePermission("analytics:read"); allowed = true; } catch { /* render denied below */ }
  if (!allowed) return <p className="p-6 text-sm">You do not have permission to view analytics.</p>;
  return <AnalyticsClient />;
}
