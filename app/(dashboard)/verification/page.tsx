import { VerificationShell } from "@/components/features/verification/verification-shell";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Verification — December 2026 Retreat" };

export default async function VerificationPage() {
  let allowed = false; let canReverse = false;
  try { await requirePermission("verification:read"); allowed = true; } catch { /* render denied below */ }
  try { await requirePermission("verification:reverse"); canReverse = true; } catch { /* verifiers cannot reverse */ }
  if (!allowed) return <p className="p-6 text-sm">You do not have permission to verify registrations.</p>;
  return <VerificationShell canReverse={canReverse} />;
}
