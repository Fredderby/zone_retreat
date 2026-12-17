"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CheckCircle2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Clock3, LoaderCircle, Lock, RotateCcw, Search, TabletSmartphone, Users, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState, type BadgeTone } from "@/components/features/common/mobile-cards";
import { invalidateFor, queryKeys } from "@/lib/query/keys";

export type VerificationRow = {
  id: string; registrationCode: string; fullNameRaw: string; gender: string; contactRaw: string | null;
  localAssemblyRaw: string | null; districtRaw: string | null; regionGroupRaw: string | null; verificationStatus: "VERIFIED" | "UNVERIFIED";
  verifiedAt: string | null; verifiedBy: string | null; verifiedById: string | null; createdAt: string;
};
type Summary = { total: number; verified: number; unverified: number; percentage: number };
type FilterOptions = { regions: string[] };

async function invalidate(queryClient: ReturnType<typeof useQueryClient>, event: "verify" | "reverse" = "verify") { await invalidateFor(event, queryClient); }

function cell(value: unknown, fallback = "—"): string { const trimmed = String(value ?? "").trim(); return trimmed || fallback; }
function initials(value: string): string { return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"; }
function formatGender(value: unknown): string {
  const normalized = cell(value, "UNKNOWN").toUpperCase();
  if (normalized === "MALE") return "Male";
  if (normalized === "FEMALE") return "Female";
  if (normalized === "OTHER") return "Other";
  return "Unknown";
}
function genderTone(value: string): string {
  if (value === "Male") return "border border-blue-200 bg-blue-50 text-blue-700";
  if (value === "Female") return "border border-rose-200 bg-rose-50 text-rose-700";
  if (value === "Other") return "border border-violet-200 bg-violet-50 text-violet-700";
  return "border border-slate-200 bg-slate-50 text-slate-600";
}
function genderBadgeTone(value: string): BadgeTone {
  if (value === "Male") return "blue";
  if (value === "Female") return "rose";
  if (value === "Other") return "violet";
  return "slate";
}

export function VerificationCards({
  rows,
  verificationLocked = false,
  canReverse = false,
  onConfirm,
  onReverse,
  loading = false,
  error = false,
}: {
  rows: VerificationRow[];
  verificationLocked?: boolean;
  canReverse?: boolean;
  onConfirm: (row: VerificationRow) => void;
  onReverse: (row: VerificationRow) => void;
  loading?: boolean;
  error?: boolean;
}) {
  return (
    <MobileCardList label="Verification records as cards">
      {loading ? <MobileCardState state="loading" message="Loading verification records…" /> : error ? <MobileCardState state="error" message="Verification records could not be loaded." /> : !rows.length ? <MobileCardState state="empty" message="No matching participants." /> : rows.map((row) => {
        const name = cell(row.fullNameRaw, "Unnamed participant");
        const verified = row.verificationStatus === "VERIFIED";
        const gender = formatGender(row.gender);
        return (
          <MobileCard
            key={row.id}
            title={name}
            subtitle={cell(row.registrationCode, row.id)}
            initials={initials(name)}
            badge={<MobileBadge tone={verified ? "emerald" : "amber"}>{verified ? "Verified" : "Pending"}</MobileBadge>}
            fields={[
              { label: "Gender", value: <MobileBadge tone={genderBadgeTone(gender)}>{gender}</MobileBadge> },
              { label: "Contact", value: cell(row.contactRaw), breakAll: true },
              { label: "Group", value: cell(row.regionGroupRaw) },
              { label: "Verified at", value: row.verifiedAt ? new Date(row.verifiedAt).toLocaleString() : "—" },
              { label: "Verifier", value: cell(row.verifiedBy), breakAll: true },
            ]}
            actions={verificationLocked ? (
              <button type="button" disabled aria-disabled="true" title="Verification is locked by the Super Admin" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 opacity-70"><Lock className="h-3.5 w-3.5" />Locked</button>
            ) : verified ? (
              canReverse ? (
                <button type="button" onClick={() => onReverse(row)} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-800 transition hover:bg-red-50"><RotateCcw className="h-3.5 w-3.5" />Reverse</button>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" />Verified</span>
              )
            ) : (
              <button type="button" onClick={() => onConfirm(row)} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-green-700 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-green-800">Verify</button>
            )}
          />
        );
      })}
    </MobileCardList>
  );
}

export function VerificationTable({ compact = false, canReverse = false, onToggleCompact }: { compact?: boolean; canReverse?: boolean; onToggleCompact?: () => void }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = compact ? 15 : 25;
  const [confirming, setConfirming] = useState<VerificationRow | null>(null);
  const [reversing, setReversing] = useState<VerificationRow | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), ...(search ? { q: search } : {}), ...(region ? { region } : {}), ...(verificationStatus ? { verificationStatus } : {}) });
  const queryString = params.toString();
  const query = useQuery({
    queryKey: [...queryKeys.verification, queryString],
    queryFn: async () => { const r = await fetch(`/api/verification?${queryString}`); if (!r.ok) throw new Error("Could not load verification"); return r.json(); },
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    placeholderData: (previousData) => previousData,
  });
  const lockQuery = useQuery({
    queryKey: ["verification-lock"],
    queryFn: async () => { const r = await fetch("/api/verification-lock"); if (!r.ok) throw new Error("Could not load verification lock"); return r.json() as Promise<{ locked: boolean; updatedByName?: string | null; updatedAt?: string | null }>; },
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const verificationLocked = Boolean(lockQuery.data?.locked ?? (query.data as { verificationLocked?: boolean } | undefined)?.verificationLocked);
  const rows: VerificationRow[] = query.data?.rows ?? [];
  const summary: Summary = query.data?.summary ?? { total: 0, verified: 0, unverified: 0, percentage: 0 };
  const total = query.data?.total ?? 0;
  const filterOptions: FilterOptions = query.data?.filters ?? { regions: [] };
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const shownFrom = total ? (page - 1) * pageSize + 1 : 0;
  const shownTo = Math.min(page * pageSize, total);
  const activeFilterCount = [search, region, verificationStatus].filter(Boolean).length;

  function clearFilters() { setPage(1); setSearch(""); setRegion(""); setVerificationStatus(""); }
  function goToPage(nextPage: number) { setPage(Math.max(1, Math.min(pageCount, nextPage))); }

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
      {verificationLocked && <div role="status" className="relative overflow-hidden rounded-[1.25rem] border border-red-200 bg-gradient-to-r from-red-50 via-white to-sky-50 px-4 py-3.5 shadow-[0_14px_36px_-26px_rgba(15,31,51,.45)]"><div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-400 to-transparent" aria-hidden="true" /><div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg shadow-red-500/30" aria-hidden="true"><Lock className="h-5 w-5" /></span><div className="min-w-0"><p className="text-sm font-bold text-slate-950">Verification locked by Super Admin</p><p className="mt-0.5 text-xs leading-5 text-slate-500">Verify and Reverse are temporarily unavailable. Registrations can still be created and will remain pending until the Super Admin unlocks verification.{lockQuery.data?.updatedByName ? ` Last changed by ${lockQuery.data.updatedByName}.` : ""}</p></div></div></div>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="Total registered" value={summary.total} icon={Users} hint="Live registrations" loading={query.isLoading} />
        <StatCard title="Verified" value={summary.verified} icon={CheckCircle2} percentage={summary.total ? Math.round((summary.verified / summary.total) * 1000) / 10 : 0} hint="Of all participants" loading={query.isLoading} />
        <StatCard title="Not yet verified" value={summary.unverified} icon={Clock3} percentage={summary.total ? Math.round((summary.unverified / summary.total) * 1000) / 10 : 0} hint="Awaiting check-in" loading={query.isLoading} />
        <StatCard title="Verification %" value={summary.percentage} icon={BadgeCheck} percentage={summary.percentage} hint="Completion rate" loading={query.isLoading} />
      </div>

      <div className="premium-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm font-semibold text-slate-950">Search &amp; refine</p><p className="mt-0.5 text-xs text-slate-500">Find attendance records and review verification status.</p></div>
          {activeFilterCount > 0 && <button type="button" onClick={clearFilters} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"><X className="h-3.5 w-3.5" />Clear {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"}</button>}
        </div>
        <div className="grid gap-3 lg:grid-cols-4">
          <label className="relative"><span className="sr-only">Search verification</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input autoFocus={compact} value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search name, contact or email…" className={`premium-input w-full pl-9 pr-3 ${compact ? "h-12 text-base" : "h-10 text-sm"}`} /></label>
          <select aria-label="Region" value={region} onChange={(e) => { setPage(1); setRegion(e.target.value); }} className="premium-input h-10 px-3"><option value="">All regions</option>{filterOptions.regions.map((v) => <option key={String(v)} value={String(v)}>{String(v)}</option>)}</select>
          <select aria-label="Verification status" value={verificationStatus} onChange={(e) => { setPage(1); setVerificationStatus(e.target.value); }} className="premium-input h-10 px-3"><option value="">All statuses</option><option value="UNVERIFIED">Unverified</option><option value="VERIFIED">Verified</option></select>
        </div>
      </div>

      <VerificationCards
        rows={rows}
        verificationLocked={verificationLocked}
        canReverse={canReverse}
        onConfirm={(row) => setConfirming(row)}
        onReverse={(row) => { setReversing(row); setReason(""); }}
        loading={query.isLoading && rows.length === 0}
        error={query.isError && rows.length === 0}
      />

      <div className="executive-table-wrap hidden 2xl:block">
        <table className={`executive-table ${compact ? "min-w-[640px]" : "min-w-[980px]"}`}>
          <thead><tr>
            <th className="p-3 text-left" scope="col">Full name</th>
            <th className="p-3 text-left" scope="col">Gender</th>
            <th className="p-3 text-left" scope="col">Contact</th>
            {!compact && <th className="p-3 text-left" scope="col">Group</th>}
            <th className="p-3 text-left" scope="col">Status</th>
            <th className="p-3 text-left" scope="col">Verified at</th>
            {!compact && <th className="p-3 text-left" scope="col">Verifier</th>}
            <th className="p-3 text-right" scope="col">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {!rows.length ? <tr><td colSpan={compact ? 6 : 8} className="table-empty">{query.isLoading ? "Loading…" : query.isError ? "Verification could not be loaded." : "No matching participants."}</td></tr> : rows.map((row) => { const name = cell(row.fullNameRaw, ""); const verified = row.verificationStatus === "VERIFIED"; return <tr key={row.id} className="hover:bg-slate-50">
              <td className="cell-name whitespace-nowrap p-3"><span className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 align-middle text-[10px] font-bold text-white shadow-sm" aria-hidden="true">{initials(name)}</span><span className="align-middle font-semibold" title={name}>{name}</span></td>
              <td className="p-3"><span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${genderTone(formatGender(row.gender))}`}>{formatGender(row.gender)}</span></td>
              <td className="p-3 font-mono text-xs whitespace-nowrap">{cell(row.contactRaw)}</td>
              {!compact && <td className="p-3 text-slate-600">{cell(row.regionGroupRaw)}</td>}
              <td className="p-3"><span className={`status-pill ${verified ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{verified ? "Verified" : "Pending"}</span></td>
              <td className="p-3 whitespace-nowrap text-xs text-slate-500">{row.verifiedAt ? new Date(row.verifiedAt).toLocaleString() : "—"}</td>
              {!compact && <td className="p-3 text-xs">{cell(row.verifiedBy)}</td>}
              <td className="p-3 text-right">{verificationLocked ? <button type="button" disabled aria-disabled="true" title="Verification is locked by the Super Admin" className={`inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 opacity-70 ${compact ? "min-h-10" : ""}`}><Lock className="h-3.5 w-3.5" />Locked</button> : verified ? (canReverse ? <button type="button" onClick={() => { setReversing(row); setReason(""); }} className={`inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50 ${compact ? "min-h-10" : ""}`}><RotateCcw className="h-3.5 w-3.5" />Reverse</button> : <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" />Verified</span>) : <button type="button" onClick={() => setConfirming(row)} className={`inline-flex items-center justify-center rounded-lg bg-green-700 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-green-800 disabled:opacity-50 ${compact ? "min-h-12 min-w-36" : ""}`}>Verify</button>}</td>
            </tr>; })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-3 rounded-[1.05rem] border border-[var(--border)] bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500" aria-live="polite"><strong className="font-semibold text-slate-800">{total}</strong> participant{total === 1 ? "" : "s"} match <span className="mx-1 text-slate-300">·</span> <strong className="font-semibold text-slate-800">{shownFrom}</strong>–<strong className="font-semibold text-slate-800">{shownTo}</strong> shown</p>
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" title="First page" aria-label="First page" disabled={page <= 1} onClick={() => goToPage(1)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronsLeft className="h-4 w-4" /></button>
          <button type="button" title="Previous page" aria-label="Previous page" disabled={page <= 1} onClick={() => goToPage(page - 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
          <span className="min-w-[6.5rem] text-center text-sm font-semibold text-slate-700">Page {page} of {pageCount}</span>
          <button type="button" title="Next page" aria-label="Next page" disabled={page >= pageCount} onClick={() => goToPage(page + 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
          <button type="button" title="Last page" aria-label="Last page" disabled={page >= pageCount} onClick={() => goToPage(pageCount)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronsRight className="h-4 w-4" /></button>
        </div>
      </div>

      {confirming && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-semibold">Confirm attendance verification</h2><p className="mt-3 text-sm text-slate-600">Mark <strong>{confirming.fullNameRaw}</strong> ({confirming.registrationCode}) as physically present. The exact time and your officer identity will be recorded.</p><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setConfirming(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="button" disabled={busy} onClick={() => void markVerified(confirming)} className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}Confirm verification</button></div></div></div>}
      {reversing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true"><form onSubmit={(e) => { e.preventDefault(); void reverse(reversing); }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-semibold">Reverse incorrect verification</h2><p className="mt-3 text-sm text-slate-600">This restores {reversing.fullNameRaw} to UNVERIFIED. A reason is required and preserved in the audit log.</p><label htmlFor="reversal-reason" className="mt-4 block text-sm font-medium">Reversal reason</label><textarea id="reversal-reason" required minLength={5} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 min-h-24 w-full rounded-lg border p-3" placeholder="Explain why this verification was incorrect…" /><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setReversing(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}Reverse verification</button></div></form></div>}
    </div>
  );
}
