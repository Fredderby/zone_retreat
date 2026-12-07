import { DietTable } from "@/components/features/diet/diet-table";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Special Diet — December 2026 Retreat" };

export default async function SpecialDietPage() {
  let allowed = false;
  try { await requirePermission("diet:read"); allowed = true; } catch { /* render denied below */ }
  if (!allowed) return <p className="p-6 text-sm">You do not have permission to access dietary and welfare information.</p>;
  return <DietTable />;
}
