"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CheckCircle2, Clock3, LoaderCircle, RotateCcw, Search, TabletSmartphone, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { invalidateFor, queryKeys } from "@/lib/query/keys";

export type VerificationRow = {
  id: string; registrationCode: string; fullNameRaw: string; gender: string; contactRaw: string | null; whatsappRaw: string | null;
  localAssemblyRaw: string | null; districtRaw: string | null; regionGroupRaw: string | null; verificationStatus: "VERIFIED" | "UNVERIFIED";
  verifiedAt: string | null; verifiedBy: string | null; verifiedById: string | null; createdAt: string;
};
type Summary = { total: number; verified: number; unverified: number; percentage: number };
type FilterOptions = { regions: string[]; districts: string[]; assemblies: string[] };

async function invalidate(queryClient: ReturnType<typeof useQueryClient>, event: "verify" | "reverse" = "verify") { await invalidateFor(event, queryClient); }

export function VerificationTable({ compact = false, onToggleCompact }: { compact?: boolean; onToggleCompact?: () => void }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [assembly, setAssembly] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = compact ? 15 : 25;
  const [confirming, setConfirming] = useState<VerificationRow | null>(null);
  const [reversing, setReversing] = useState<VerificationRow | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), ...(search ? { q: search } : {}), ...(region ? { region } : {}), ...(district ? { district } : {}), ...(assembly ? { assembly } : {}), ...(verificationStatus ? { verificationStatus } : {}) });
  const queryString = params.toString();
  const query = useQuery({ queryKey: [...queryKeys.verification, queryString], queryFn: async () => { const r = await fetch(`/api/verification?${queryString}`); if (!r.ok) throw new Error("Could not load verification"); return r.json(); } });
  const rows: VerificationRow[] = query.data?.rows ?? [];
  const summary: Summary = query.data?.summary ?? { total: 0, verified: 0, unverified: 0, percentage: 0 };
  const total = query.data?.total ?? 0;
  const filterOptions: FilterOptions = query.data?.filters ?? { regions: [], districts: [], assemblies: [] };

  async function markVerified(row: VerificationRow) {
    setBusy(true);
    try { const response = await fetch(`/api/verification/${row.id}`, { method: "POST" }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error ?? "Could not verify registration."); toast.success(`${row.fullNameRaw} marked as verified.`); setConfirming(null); await invalidate(queryClient, "verify"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not verify registration."); }
    finally { setBusy(false); }
  }

  async function reverse(row: VerificationRow) {
    if (reason.trim().length < 5) { toast.error("A reversal reason of at least 5 characters is required."); return; }
    setBusy(true);
    try { const response = await fetch(`/api/verification/${row.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error ?? "Could not reverse verification."); toast.success("Verification reversed; audit reason recorded."); setReversing(null); setReason(""); await invalidate(queryClient, "reverse"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not reverse verification."); }
    finally { setBusy(false); }
  }

  return (
    <div className={`mx-auto max-w-[1500px] space-y-4 px-1 py-2 ${compact ? "compact-verification" : ""}`}>
      <PageHeader eyebrow="Entrance operations" title="Verification" description="Confirm physical attendance with officer identity and an auditable timestamp. Every participant is counted once." actions={onToggleCompact ? <button type="button" onClick={onToggleCompact} className="header-action-secondary"><TabletSmartphone className="h-4 w-4" />{compact ? "Exit compact mode" : "Compact mode"}</button> : undefined} meta={<><span>{summary.total.toLocaleString()} registered</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>{summary.verified.toLocaleString()} verified</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>{summary.percentage}% complete</span></>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><div className="premium-card p-4"><p className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500"><Users className="h-4 w-4" />Total registered</p><p className="mt-2 text-2xl font-semibold">{summary.total}</p></div><div className="premium-card p-4"><p className="flex items-center gap-2 text-xs font-semibold uppercase text-green-700"><CheckCircle2 className="h-4 w-4" />Verified</p><p className="mt-2 text-2xl font-semibold">{summary.verified}</p></div><div className="premium-card p-4"><p className="flex items-center gap-2 text-xs font-semibold uppercase text-amber-700"><Clock3 className="h-4 w-4" />Not yet verified</p><p className="mt-2 text-2xl font-semibold">{summary.unverified}</p></div><div className="premium-card p-4"><p className="flex items-center gap-2 text-xs font-semibold uppercase text-blue-700"><BadgeCheck className="h-4 w-4" />Verification %</p><p className="mt-2 text-2xl font-semibold">{summary.percentage}%</p></div></div>

      <div className="premium-card grid gap-3 p-4 lg:grid-cols-5"><label className="relative lg:col-span-2"><span className="sr-only">Search verification</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input autoFocus={compact} value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Registration ID, full name, contact or WhatsApp…" className={`premium-input w-full pl-9 pr-3 ${compact ? "h-12 text-base" : "h-10 text-sm"}`} /></label><select value={region} onChange={(e) => { setPage(1); setRegion(e.target.value); }} className="premium-input h-10 px-3"><option value="">All regions</option>{filterOptions.regions.map((v) => <option key={String(v)} value={String(v)}>{String(v)}</option>)}</select><select value={district} onChange={(e) => { setPage(1); setDistrict(e.target.value); }} className="premium-input h-10 px-3"><option value="">All districts</option>{filterOptions.districts.map((v) => <option key={String(v)} value={String(v)}>{String(v)}</option>)}</select><select value={assembly} onChange={(e) => { setPage(1); setAssembly(e.target.value); }} className="premium-input h-10 px-3"><option value="">All assemblies</option>{filterOptions.assemblies.map((v) => <option key={String(v)} value={String(v)}>{String(v)}</option>)}</select><select value={verificationStatus} onChange={(e) => { setPage(1); setVerificationStatus(e.target.value); }} className="premium-input h-10 px-3"><option value="">All statuses</option><option value="UNVERIFIED">Unverified</option><option value="VERIFIED">Verified</option></select></div>

      <div className="executive-table-wrap"><table className={`executive-table ${compact ? "min-w-[760px]" : "min-w-[1250px]"}`}><thead><tr><th className="p-3 text-left">Registration ID</th><th className="p-3 text-left">Full Name</th><th className="p-3 text-left">Gender</th><th className="p-3 text-left">Contact Number</th>{!compact && <><th className="p-3 text-left">Local Assembly</th><th className="p-3 text-left">District</th><th className="p-3 text-left">Region/Group</th></>}<th className="p-3 text-left">Status</th><th className="p-3 text-left">Verification Date</th>{!compact && <th className="p-3 text-left">Verified By</th>}<th className="p-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{!rows.length ? <tr><td colSpan={compact ? 6 : 10} className="p-8 text-center text-slate-500">{query.isLoading ? "Loading…" : "No matching participants."}</td></tr> : rows.map((row) => <tr key={row.id} className="hover:bg-slate-50"><td className="p-3 font-mono text-xs">{row.registrationCode}</td><td className="p-3"><p className="font-semibold">{row.fullNameRaw}</p><p className="text-xs text-slate-500">{row.whatsappRaw ? `WA: ${row.whatsappRaw}` : ""}</p></td><td className="p-3">{row.gender}</td><td className="p-3 font-mono text-xs">{row.contactRaw ?? "—"}</td>{!compact && <><td className="p-3">{row.localAssemblyRaw ?? "—"}</td><td className="p-3">{row.districtRaw ?? "—"}</td><td className="p-3">{row.regionGroupRaw ?? "—"}</td></>}<td className="p-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${row.verificationStatus === "VERIFIED" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{row.verificationStatus}</span></td><td className="p-3 whitespace-nowrap text-xs text-slate-500">{row.verifiedAt ? new Date(row.verifiedAt).toLocaleString() : "—"}</td>{!compact && <td className="p-3 text-xs">{row.verifiedBy ?? "—"}</td>}<td className="p-3 text-right">{row.verificationStatus === "VERIFIED" ? <button type="button" onClick={() => { setReversing(row); setReason(""); }} className={`inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50 ${compact ? "min-h-10" : ""}`}><RotateCcw className="h-3.5 w-3.5" />Reverse</button> : <button type="button" onClick={() => setConfirming(row)} className={`inline-flex items-center justify-center rounded-lg bg-green-700 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white shadow-sm hover:bg-green-800 disabled:opacity-50 ${compact ? "min-h-12 min-w-36" : ""}`}>MARK AS VERIFIED</button>}</td></tr>)}</tbody></table></div>
      <div className="flex items-center justify-between text-sm text-slate-500"><span>{total} participants match</span><div className="flex gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><span>Page {page}</span><button type="button" disabled={page * pageSize >= total} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></div>

      {confirming && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-semibold">Confirm attendance verification</h2><p className="mt-3 text-sm text-slate-600">Mark <strong>{confirming.fullNameRaw}</strong> ({confirming.registrationCode}) as physically present. The exact time and your officer identity will be recorded.</p><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setConfirming(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="button" disabled={busy} onClick={() => void markVerified(confirming)} className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}Confirm verification</button></div></div></div>}
      {reversing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true"><form onSubmit={(e) => { e.preventDefault(); void reverse(reversing); }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-semibold">Reverse incorrect verification</h2><p className="mt-3 text-sm text-slate-600">This restores {reversing.fullNameRaw} to UNVERIFIED. A reason is required and preserved in the audit log.</p><label htmlFor="reversal-reason" className="mt-4 block text-sm font-medium">Reversal reason</label><textarea id="reversal-reason" required minLength={5} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 min-h-24 w-full rounded-lg border p-3" placeholder="Explain why this verification was incorrect…" /><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setReversing(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}Reverse verification</button></div></form></div>}
    </div>
  );
}
