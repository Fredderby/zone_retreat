import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RegistrationDetail } from "@/components/features/registrations/registration-detail";
import { getRegistration } from "@/lib/registration-query";
import { requirePermission } from "@/lib/rbac";

export default async function RegistrationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  let allowed = false; let canEdit = false;
  try { await requirePermission("registrations:read"); allowed = true; } catch { /* handled */ }
  try { await requirePermission("registrations:write"); canEdit = true; } catch { /* read-only for verifiers */ }
  if (!allowed) redirect("/dashboard");

  const { id } = await params;
  const registration = await getRegistration(id);
  if (!registration) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-1 py-2">
      <Link href="/registrations" className="inline-flex min-h-11 items-center text-sm font-medium text-slate-500 hover:text-slate-900">← Back to registrations</Link>
      <RegistrationDetail registration={registration} canEdit={canEdit} />
    </div>
  );
}
