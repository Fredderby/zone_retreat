import { EventRegistrationForm } from "@/components/features/registrations/event-registration-form";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Event registration — December 2026 Retreat" };

export default async function EventRegistrationPage() {
  let allowed = false;
  try { await requirePermission("registrations:create"); allowed = true; } catch { /* redirect handled by proxy */ }
  if (!allowed) return <p className="p-6 text-sm">You do not have permission to create registrations.</p>;
  return <EventRegistrationForm />;
}
