"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight, Eye, LoaderCircle, RefreshCw, ScrollText, Search, X } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState } from "@/components/features/common/mobile-cards";
import { queryKeys } from "@/lib/query/keys";

export type AuditRow = { id: string; user: string; action: string; entityType: string; entityId: string | null; createdAt: string; details: unknown; ip: string | null };
type AuditResponse = { rows: AuditRow[]; total: number; page?: number; pageSize?: number; filters?: { actions: string[]; entityTypes: string[] } };

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: "Login successful",
  LOGIN_FAILED: "Login failed",
  ADMIN_SEEDED: "Admin created",
  EVENT_REGISTRATION_CREATED: "Registration created",
  PUBLIC_REGISTRATION_CREATED: "Public self-registration",
  REGISTRATION_IMPORT: "Import completed",
  REGISTRATION_UPDATE: "Registration updated",
  REGISTRATION_CREATED: "Registration created",
  REGISTRATION_DELETED: "Registration deleted",
  VERIFICATION: "Verification recorded",
  VERIFICATION_LOCKED: "Verification locked",
  VERIFICATION_UNLOCKED: "Verification unlocked",
  ONSITE_REGISTRATION_ENABLED: "On-site registration enabled",
  ONSITE_REGISTRATION_DISABLED: "On-site registration disabled",
  HEADCOUNT_CREATED: "Headcount recorded",
  HEADCOUNT_UPDATED: "Headcount updated",
  HEADCOUNT_DELETED: "Headcount deleted",
  BAPTISM_UPDATED: "Baptism breakdown updated",
  VERIFICATION_REVERSED: "Verification reversed",
  VERIFICATION_REVERSAL: "Verification reversed",
  DUPLICATE_REVIEW_KEPT: "Duplicate kept",
  DUPLICATE_REVIEW_CORRECTED: "Duplicate corrected",
  DUPLICATE_REVIEW_RESOLVED: "Duplicate resolved",
  BACKUP_CREATED: "Backup created",
  BACKUP_RESTORED: "Backup restored",
  USER_CREATED: "User created",
  USER_UPDATED: "User updated",
  PASSWORD_RESET_ISSUED: "Password reset issued",
  PASSWORD_RESET_COMPLETED: "Password reset completed",
  SETTINGS_UPDATED: "Settings updated",
};

const ENTITY_LABELS: Record<string, string> = {
  User: "User",
  Registration: "Registration",
  ImportBatch: "Import batch",
  DuplicateReview: "Duplicate review",
  BackupRecord: "Backup",
  AppSetting: "Setting",
  AuditLog: "Audit log",
};

const FIELD_LABELS: Record<string, string> = {
  type: "Type",
  action: "Action",
  email: "Email",
  ip: "IP address",
  verifiedAt: "Verified at",
  registrationCode: "Registration ID",
  fileName: "File",
  totalRows: "Total rows",
  imported: "Imported",
  importedCount: "Imported",
  exactDuplicates: "Exact duplicates",
  possibleDuplicates: "Possible duplicates",
  invalid: "Invalid",
  duplicateCount: "Duplicates",
  reviewType: "Review type",
  sourceRowIndex: "Source row",
  fromRow: "From row",
  toRow: "To row",
  registrationId: "Registration record",
  createdRegistrationId: "New registration",
  resolutionNotes: "Notes",
  reason: "Reason",
  fileSize: "File size",
  backupType: "Backup type",
  attendeeOnSite: "Attendee on-site",
  fields: "Fields",
  edits: "Edits",
  status: "Status",
  count: "Count",
  total: "Total",
  durationMs: "Duration",
  role: "Role",
  name: "Name",
};

const SKIP_DETAIL_KEYS = new Set(["__proto__", "constructor", "prototype", "password", "passwordHash", "token", "tokenHash", "secret"]);

function humanizeIdentifier(value: string): string {
  return value
    .replaceAll("_", " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (character) => character.toUpperCase());
}

function readableValue(value: unknown): string {
  if (value === null || value === undefined) return "Not recorded";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" || typeof value === "bigint") return value.toLocaleString();
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "Not recorded";
    if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
      const date = new Date(trimmed);
      if (!Number.isNaN(date.getTime())) return date.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    return trimmed;
  }
  if (Array.isArray(value)) return value.length ? value.map((item) => readableValue(item)).join(", ") : "Not recorded";
  if (typeof value === "object") return "See details";
  return String(value);
}

function parseDetails(details: unknown): Record<string, unknown> | null {
  if (details && typeof details === "object" && !Array.isArray(details)) return details as Record<string, unknown>;
  if (typeof details !== "string") return null;
  try {
    const parsed = JSON.parse(details) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch { return null; }
}

function detailEntries(details: unknown): [string, string][] {
  const parsed = parseDetails(details);
  if (parsed) {
    const entries: [string, string][] = [];
    for (const [key, value] of Object.entries(parsed)) {
      if (SKIP_DETAIL_KEYS.has(key)) continue;
      if (value && typeof value === "object" && !Array.isArray(value)) {
        const nested = detailEntries(value);
        if (nested.length) entries.push([FIELD_LABELS[key] ?? humanizeIdentifier(key), nested.map(([nestedKey, nestedValue]) => `${nestedKey}: ${nestedValue}`).join(" · ")]);
        continue;
      }
      entries.push([FIELD_LABELS[key] ?? humanizeIdentifier(key), readableValue(value)]);
    }
    return entries;
  }

  const text = readableValue(details);
  return text && text !== "Not recorded" ? [["Details", text]] : [];
}

function summaryFor(row: AuditRow): string {
  const details = parseDetails(row.details) ?? {};
  const action = row.action.toUpperCase();

  if (action === "LOGIN_SUCCESS") return "Signed in successfully";
  if (action === "LOGIN_FAILED") return "Sign-in failed" + (details.email ? ` for ${readableValue(details.email)}` : "");
  if (action === "ADMIN_SEEDED") return details.email ? `Admin created for ${readableValue(details.email)}` : "Super admin created";
  if (action === "EVENT_REGISTRATION_CREATED") {
    const code = details.registrationCode ? ` · ${readableValue(details.registrationCode)}` : "";
    const onSite = details.attendeeOnSite === true ? " · verified on-site" : "";
    return `Member registered${code}${onSite}`;
  }
  if (action === "PUBLIC_REGISTRATION_CREATED") {
    const code = details.registrationCode ? ` · ${readableValue(details.registrationCode)}` : "";
    return `Self-registration received${code} (pending verification)`;
  }
  if (action === "REGISTRATION_DELETED") {
    const name = details.fullName ? readableValue(details.fullName) : "Registration";
    const code = details.registrationCode ? ` · ${readableValue(details.registrationCode)}` : "";
    return `Deleted ${name}${code}`;
  }
  if (action === "REGISTRATION_IMPORT") {
    const total = details.totalRows ?? details.imported ?? details.importedCount;
    return total !== undefined ? `Imported ${readableValue(total)} registration${Number(total) === 1 ? "" : "s"}` : "Registration import completed";
  }
  if (action === "DUPLICATE_REVIEW_KEPT") return "Duplicate kept as a separate registration";
  if (action === "DUPLICATE_REVIEW_CORRECTED") return "Duplicate corrected and added as a registration";
  if (action === "ONSITE_REGISTRATION_ENABLED") return "On-site registration turned on for all accounts";
  if (action === "ONSITE_REGISTRATION_DISABLED") return "On-site registration turned off for all accounts";
  if (action === "VERIFICATION") return "Attendance verified";
  if (action === "VERIFICATION_REVERSAL" || action === "VERIFICATION_REVERSED") return details.reason ? `Verification reversed: ${readableValue(details.reason)}` : "Verification reversed";
  if (action.includes("BACKUP") && action.includes("RESTORE")) return "Backup restored";
  if (action.includes("BACKUP")) return "Backup created";
  if (action.includes("PASSWORD_RESET")) return "Password reset activity";
  if (action.includes("SETTINGS")) return "Settings updated";

  const entries = detailEntries(row.details).filter(([label]) => label !== "Details");
  return entries.length ? entries.slice(0, 2).map(([, value]) => value).filter(Boolean).join(" · ") : "Activity recorded";
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function AuditCards({
  rows,
  onViewDetails,
  loading = false,
  error = false,
}: {
  rows: AuditRow[];
  onViewDetails: (row: AuditRow) => void;
  loading?: boolean;
  error?: boolean;
}) {
  return (
    <MobileCardList label="Audit events as cards">
      {loading ? <MobileCardState state="loading" message="Loading audit events…" /> : error ? <MobileCardState state="error" message="Audit log could not be loaded." /> : !rows.length ? <MobileCardState state="empty" message="No audit events match." /> : rows.map((row) => {
        const actionLabel = ACTION_LABELS[row.action] ?? humanizeIdentifier(row.action);
        const entityLabel = ENTITY_LABELS[row.entityType] ?? humanizeIdentifier(row.entityType);
        const entries = detailEntries(row.details);
        const preview = entries.slice(0, 2).map(([label, value]) => `${label}: ${value}`).join(" · ");
        return (
          <MobileCard
            key={row.id}
            title={actionLabel}
            subtitle={formatDate(row.createdAt)}
            initials={(row.user || "S").trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "S"}
            badge={<MobileBadge tone="blue">{entityLabel}</MobileBadge>}
            fields={[
              { label: "User", value: row.user.trim() || "—", breakAll: true },
              { label: "When", value: formatDate(row.createdAt) },
              { label: "Record", value: row.entityId ? `${entityLabel} · ${row.entityId}` : entityLabel, breakAll: true },
              { label: "Summary", value: summaryFor(row) },
              ...(preview ? [{ label: "Details", value: preview }] : []),
            ]}
            actions={<button type="button" onClick={() => onViewDetails(row)} className="inline-flex min-h-11 items-center rounded-lg border border-sky-200 bg-white px-3 text-xs font-semibold text-blue-700 transition hover:bg-sky-50 active:bg-sky-100"><Eye className="mr-1.5 h-3.5 w-3.5" />View details</button>}
          />
        );
      })}
    </MobileCardList>
  );
}

export function AuditTable() {
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const queryString = useMemo(() => { const p = new URLSearchParams({ page: String(page), pageSize: String(pageSize) }); if (q) p.set("q", q); if (action) p.set("action", action); if (entityType) p.set("entityType", entityType); return p.toString(); }, [q, action, entityType, page]);
  const query = useQuery({
    queryKey: [...queryKeys.audit, queryString],
    queryFn: async () => { const response = await fetch(`/api/audit?${queryString}`); if (!response.ok) throw new Error("Could not load audit log"); return response.json() as Promise<AuditResponse>; },
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    placeholderData: (previousData) => previousData,
  });
  const data = query.data ?? { rows: [], total: 0 };
  const total = data.total;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const shownFrom = total ? (page - 1) * pageSize + 1 : 0;
  const shownTo = Math.min(page * pageSize, total);
  const activeFilterCount = [q, action, entityType].filter(Boolean).length;
  const [selected, setSelected] = useState<AuditRow | null>(null);

  function clearFilters() { setPage(1); setQ(""); setAction(""); setEntityType(""); }
  function goToPage(nextPage: number) { setPage(Math.max(1, Math.min(pageCount, nextPage))); }

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-1 py-2">
      <PageHeader eyebrow="Accountability" title="Audit log" description="Login, registration, verification, import, duplicate, backup, restore, user and permission activity — presented in plain readable text." meta={<><span>{total.toLocaleString()} recorded events</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Newest first</span></>} />

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Audit summary">
        <StatCard title="Recorded events" value={total} icon={ScrollText} hint="Across the current filters" loading={query.isLoading} />
        <StatCard title="Result window" value={shownTo - shownFrom + (total ? 1 : 0)} displayValue={`${shownFrom}–${shownTo}`} icon={ScrollText} hint={`Page ${page} of ${pageCount}`} loading={query.isLoading} />
        <StatCard title="Live sync" value={query.isFetching ? 1 : 100} icon={RefreshCw} percentage={query.isFetching ? 100 : 100} hint={query.isFetching ? "Syncing…" : "Auto-updating · no reload needed"} loading={query.isLoading} />
      </section>

      <div className="premium-card p-4">
        <div className="mb-3 flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-950">Search &amp; refine</p><p className="mt-0.5 text-xs text-slate-500">Find events by user, action, record, or readable detail text.</p></div>{activeFilterCount > 0 && <button type="button" onClick={clearFilters} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"><X className="h-3.5 w-3.5" />Clear {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"}</button>}</div>
        <div className="grid gap-3 lg:grid-cols-4">
          <label className="relative lg:col-span-2"><span className="sr-only">Search audit</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} placeholder="Search user, action, record or details…" className="premium-input h-11 w-full pl-9 pr-3 text-sm" /></label>
          <select aria-label="Action" value={action} onChange={(e) => { setPage(1); setAction(e.target.value); }} className="premium-input h-11 px-3"><option value="">All actions</option>{(data.filters?.actions ?? []).map((a) => <option key={a} value={a}>{ACTION_LABELS[a] ?? humanizeIdentifier(a)}</option>)}</select>
          <select aria-label="Entity type" value={entityType} onChange={(e) => { setPage(1); setEntityType(e.target.value); }} className="premium-input h-11 px-3"><option value="">All entities</option>{(data.filters?.entityTypes ?? []).map((a) => <option key={a} value={a}>{ENTITY_LABELS[a] ?? humanizeIdentifier(a)}</option>)}</select>
        </div>
      </div>

      <AuditCards
        rows={data.rows}
        onViewDetails={(row) => setSelected(row)}
        loading={query.isLoading && data.rows.length === 0}
        error={query.isError && data.rows.length === 0}
      />

      <div className="executive-table-wrap hidden 2xl:block">
        <table className="executive-table min-w-[980px]">
          <thead><tr><th className="p-3 text-left" scope="col">Date</th><th className="p-3 text-left" scope="col">User</th><th className="p-3 text-left" scope="col">Activity</th><th className="p-3 text-left" scope="col">Record</th><th className="p-3 text-left" scope="col">Summary</th><th className="p-3 text-right" scope="col">View</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {!data.rows.length ? <tr><td colSpan={6} className="table-empty">{query.isLoading ? <LoaderCircle className="mx-auto h-5 w-5 animate-spin" /> : query.isError ? "Audit log could not be loaded." : "No audit events match."}</td></tr> : data.rows.map((row) => {
              const entries = detailEntries(row.details);
              const preview = entries.slice(0, 2).map(([label, value]) => `${label}: ${value}`).join(" · ");
              return <tr key={row.id} className="hover:bg-slate-50">
                <td className="p-3 whitespace-nowrap text-xs text-slate-500">{formatDate(row.createdAt)}</td>
                <td className="cell-name whitespace-nowrap p-3"><span className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 align-middle text-[10px] font-bold text-white shadow-sm" aria-hidden="true">{(row.user || "S").trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "S"}</span><span className="align-middle font-semibold">{row.user}</span></td>
                <td className="p-3"><span className="inline-flex rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{ACTION_LABELS[row.action] ?? humanizeIdentifier(row.action)}</span></td>
                <td className="p-3"><p className="text-xs font-semibold text-slate-800">{ENTITY_LABELS[row.entityType] ?? humanizeIdentifier(row.entityType)}</p>{row.entityId && <p className="mt-0.5 font-mono text-[11px] text-slate-500">{row.entityId}</p>}</td>
                <td className="max-w-[420px] p-3"><p className="text-xs font-semibold leading-5 text-slate-800">{summaryFor(row)}</p>{preview && <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-500">{preview}</p>}</td>
                <td className="p-3 text-right"><button type="button" onClick={() => setSelected(row)} className="executive-table-action"><Eye className="mr-1.5 h-3.5 w-3.5" />View details</button></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 rounded-[1.05rem] border border-[var(--border)] bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500" aria-live="polite"><strong className="font-semibold text-slate-800">{shownFrom}</strong>–<strong className="font-semibold text-slate-800">{shownTo}</strong> of <strong className="font-semibold text-slate-800">{total}</strong> event{total === 1 ? "" : "s"}</p>
        <div className="flex items-center gap-1">
          <button type="button" title="First page" aria-label="First page" disabled={page <= 1} onClick={() => goToPage(1)} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronsLeft className="h-4 w-4" /></button>
          <button type="button" title="Previous page" aria-label="Previous page" disabled={page <= 1} onClick={() => goToPage(page - 1)} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
          <span className="min-w-[6.5rem] text-center text-sm font-semibold text-slate-700">Page {page} of {pageCount}</span>
          <button type="button" title="Next page" aria-label="Next page" disabled={page >= pageCount} onClick={() => goToPage(page + 1)} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
          <button type="button" title="Last page" aria-label="Last page" disabled={page >= pageCount} onClick={() => goToPage(pageCount)} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronsRight className="h-4 w-4" /></button>
        </div>
      </div>

      {selected && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-3 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="audit-detail-title">
        <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-600">Audit record</p><h2 id="audit-detail-title" className="mt-1 text-xl font-bold tracking-[-0.02em] text-slate-950">{ACTION_LABELS[selected.action] ?? humanizeIdentifier(selected.action)}</h2><p className="mt-1 text-sm text-slate-500">{formatDate(selected.createdAt)} · {selected.user}</p></div>
            <button type="button" onClick={() => setSelected(null)} aria-label="Close audit details" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"><X className="h-5 w-5" /></button>
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50/80 p-3"><dt className="text-xs font-semibold text-slate-500">User</dt><dd className="mt-1 break-words text-sm font-semibold text-slate-900">{selected.user}</dd></div>
            <div className="rounded-xl bg-slate-50/80 p-3"><dt className="text-xs font-semibold text-slate-500">Record</dt><dd className="mt-1 break-words text-sm font-semibold text-slate-900">{ENTITY_LABELS[selected.entityType] ?? humanizeIdentifier(selected.entityType)}{selected.entityId ? ` · ${selected.entityId}` : ""}</dd></div>
            <div className="rounded-xl bg-slate-50/80 p-3"><dt className="text-xs font-semibold text-slate-500">When</dt><dd className="mt-1 text-sm font-semibold text-slate-900">{formatDate(selected.createdAt)}</dd></div>
            <div className="rounded-xl bg-slate-50/80 p-3"><dt className="text-xs font-semibold text-slate-500">IP address</dt><dd className="mt-1 break-words text-sm font-semibold text-slate-900">{selected.ip || "Not recorded"}</dd></div>
          </dl>

          <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/60 p-4"><p className="text-xs font-bold uppercase tracking-[0.1em] text-sky-700">Summary</p><p className="mt-2 text-sm leading-6 text-slate-800">{summaryFor(selected)}</p></div>

          <h3 className="mt-6 text-sm font-bold text-slate-950">Details</h3>
          {(() => { const entries = detailEntries(selected.details); return entries.length ? <dl className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200">{entries.map(([label, value], index) => <div key={`${label}-${index}`} className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4"><dt className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{label}</dt><dd className="break-words text-sm leading-6 text-slate-800">{value}</dd></div>)}</dl> : <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No additional details recorded.</p>; })()}

          <div className="mt-6 flex justify-end"><button type="button" onClick={() => setSelected(null)} className="inline-flex min-h-11 items-center rounded-xl bg-[#0b1f3a] px-5 py-2.5 text-sm font-semibold text-white">Close</button></div>
        </div>
      </div>}
    </div>
  );
}
