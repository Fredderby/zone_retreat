import { RegistrationTable } from "@/components/features/registrations/registration-table";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Registrations — December 2026 Retreat" };

export default async function RegistrationsPage() {
  let allowed = false;
  try { await requirePermission("registrations:read"); allowed = true; } catch { /* redirect handled by proxy */ }
  if (!allowed) return <p className="p-6 text-sm">You do not have permission to view registrations.</p>;
  return <RegistrationTable />;
}
