import { AuditTable } from "@/components/features/audit/audit-table";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "Audit log — December 2026 Retreat" };

export default async function AuditPage() { let allowed = false; try { await requirePermission("audit:read"); allowed = true; } catch { /* render denied below */ } if (!allowed) return <p className="p-6 text-sm">You do not have permission to view the audit log.</p>; return <AuditTable />; }
