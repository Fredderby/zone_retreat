import { RegistrationTable } from "@/components/features/registrations/registration-table";
import { requirePermission, type SessionUser } from "@/lib/rbac";

export const metadata = { title: "Registrations — December 2026 Retreat" };

export default async function RegistrationsPage() {
  let user: SessionUser | null = null;
  try { user = await requirePermission("registrations:read"); } catch { /* redirect handled by proxy */ }
  if (!user) return <p className="p-6 text-sm">You do not have permission to view registrations.</p>;
  return <RegistrationTable canDelete={user.role === "SUPER_ADMIN"} />;
}
