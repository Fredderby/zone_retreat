import { redirect } from "next/navigation";
import { DuplicateReview } from "@/components/features/import/duplicate-review";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Possible duplicates — December 2026 Retreat" };

export default async function ReviewPage() {
  let allowed = false;
  try { await requirePermission("import:write"); allowed = true; } catch { /* redirect */ }
  if (!allowed) redirect("/dashboard");
  return <DuplicateReview />;
}
