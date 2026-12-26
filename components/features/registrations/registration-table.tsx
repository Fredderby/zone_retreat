"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { invalidateFor, queryKeys } from "@/lib/query/keys";
import { ArrowDown, ArrowUp, ArrowUpDown, BookUser, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download, LoaderCircle, Search, Settings2, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { MobileRegistrationCards } from "./mobile-registration-cards";
import { RegistrationPrintDocument, type RegistrationPrintData, type RegistrationPrintColumn } from "./registration-print-document";

type RegistrationRow = { [key: string]: string | number | boolean | null };
type FilterOptions = { regions: string[]; districts: string[]; assemblies: string[]; ageGroups: string[]; churchStatuses: string[] };

const REMOVED_FILTER_PARAMS = ["district", "assembly", "churchStatus"] as const;
const CLEAR_FILTER_PARAMS = ["q", "category", "membership", "region", "verified", ...REMOVED_FILTER_PARAMS] as const;
const PAGE_SIZE_OPTIONS = ["10", "20", "50", "100"];
const LIVE_REFRESH_MS = 5000;

const columns = [
  ["fullNameRaw", "Full name"],
  ["gender", "Gender"],
  ["ageGroup", "Age"],
  ["contactRaw", "Contact"],
  ["regionGroupRaw", "Group"],
  ["departmentUnit", "Role status"],
  ["churchStatusRaw", "Category"],
  ["verificationStatus", "Verification"],
] as const;

const filters = [
  ["category", "All categories", [["Adult", "Adult"], ["Youth", "Youth"], ["Children", "Children"], ["Campus", "Campus"]]],
  ["membership", "Membership status: all", [["NON_MEMBER", "Non-member"], ["MEMBER", "Member"]]],
  ["region", "All regions", null],
  ["verified", "Verification: all", [["verified", "Verified"], ["unverified", "Unverified"]]],
] as const;

const ALL_COLUMN_KEYS = columns.map(([key]) => key) as string[];

function cell(value: unknown, fallback = "—"): string {
  const trimmed = String(value ?? "").trim();
  return trimmed || fallback;
}

function displayName(value: unknown): string { return cell(value, ""); }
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
function verification(value: unknown): string { return cell(value, "UNVERIFIED").toUpperCase(); }

function SortIcon({ active, order }: { active: boolean; order: string }) {
  if (!active) return <ArrowUpDown className="h-3 w-3 opacity-35" />;
  return order === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />;
}

export function RegistrationTable({ canDelete = false }: { canDelete?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const current = Object.fromEntries(searchParams.entries());
  const [search, setSearch] = useState(current.q ?? "");
  const [deleteTarget, setDeleteTarget] = useState<RegistrationRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [selectedColumns, setSelectedColumns] = useState<string[]>(ALL_COLUMN_KEYS);
  const [showColumnPicker, setShowColumnPicker] = useState(false);
  const [preparingPrint, setPreparingPrint] = useState(false);
  const [printJob, setPrintJob] = useState<RegistrationPrintData | null>(null);
  const printTimer = useRef<number | null>(null);

  useEffect(() => {
    const reset = () => { setPreparingPrint(false); setPrintJob(null); };
    window.addEventListener("afterprint", reset);
    return () => {
      window.removeEventListener("afterprint", reset);
      if (printTimer.current) window.clearTimeout(printTimer.current);
    };
  }, []);

  const queryString = useMemo(() => {
    const p = new URLSearchParams(searchParams.toString());
    for (const key of REMOVED_FILTER_PARAMS) p.delete(key);
    return p.toString();
  }, [searchParams]);

  useEffect(() => { setSearch(current.q ?? ""); }, [current.q]);
  useEffect(() => {
    if (search === (current.q ?? "")) return; // mounting must preserve page + active filters
    const timer = window.setTimeout(() => { setParam("q", search); }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function replaceWith(params: URLSearchParams) { router.replace(`${pathname}?${params.toString()}`, { scroll: false }); }
  function setParam(key: string, value: string, resetPage = true) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value); else params.delete(key);
    if (resetPage) params.set("page", "1");
    replaceWith(params);
  }

  function clearFilters() {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of CLEAR_FILTER_PARAMS) params.delete(key);
    params.set("page", "1");
    replaceWith(params);
    setSearch("");
  }

  const query = useQuery({
    queryKey: [...queryKeys.registrations, queryString],
    queryFn: async () => { const r = await fetch(`/api/registrations?${queryString}`); if (!r.ok) throw new Error("Could not load registrations"); return r.json(); },
    refetchInterval: LIVE_REFRESH_MS,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    placeholderData: (previousData) => previousData,
  });
  const options = useQuery({ queryKey: ["registration-filters"], queryFn: async () => { const r = await fetch("/api/registrations/filters"); return r.json() as Promise<FilterOptions>; } });

  const rows: RegistrationRow[] = query.data?.rows ?? [];
  const total: number = query.data?.total ?? 0;
  const page = Math.max(1, Number(current.page ?? 1) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(String(current.pageSize ?? "20")) ? Number(current.pageSize ?? 20) : 20;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const shownFrom = total ? (page - 1) * pageSize + 1 : 0;
  const shownTo = Math.min(page * pageSize, total);
  const activeFilterCount = CLEAR_FILTER_PARAMS.filter((key) => Boolean(current[key])).length;
  const verifiedOnPage = rows.filter((row) => row.verificationStatus === "VERIFIED").length;

  const selectedColumnDefs: RegistrationPrintColumn[] = useMemo(
    () => columns.filter(([key]) => selectedColumns.includes(key)).map(([key, label]) => ({ key, label })),
    [selectedColumns],
  );

  const excelUrl = useMemo(() => {
    const p = new URLSearchParams(searchParams.toString());
    const trimmedSearch = search.trim();
    if (trimmedSearch) p.set("q", trimmedSearch); else p.delete("q");
    p.delete("page"); p.delete("pageSize"); p.delete("format"); p.delete("columns");
    for (const key of REMOVED_FILTER_PARAMS) p.delete(key);
    p.set("columns", selectedColumnDefs.map((column) => column.key).join(","));
    p.set("format", "xlsx");
    return `/api/registrations/export?${p.toString()}`;
  }, [searchParams, search, selectedColumnDefs]);

  function toggleColumn(key: string) {
    setSelectedColumns((current) => {
      if (current.includes(key)) {
        if (current.length === 1) return current;
        return current.filter((entry) => entry !== key);
      }
      return columns.map(([entry]) => entry).filter((entry) => entry === key || current.includes(entry));
    });
  }

  function printFilterSummary(): string[] {
    const chips: string[] = [];
    const trimmedSearch = search.trim();
    if (trimmedSearch) chips.push(`Search: ${trimmedSearch}`);
    if (current.category) chips.push(`Category: ${current.category}`);
    if (current.membership) chips.push(`Membership: ${current.membership === "NON_MEMBER" ? "Non-member" : "Member"}`);
    if (current.region) chips.push(`Region: ${current.region}`);
    if (current.verified) chips.push(`Verification: ${current.verified === "verified" ? "Verified" : "Unverified"}`);
    return chips;
  }

  async function exportPdf() {
    if (preparingPrint) return;
    if (!selectedColumns.length) {
      toast.error("Select at least one column to export.");
      return;
    }
    setPreparingPrint(true);
    try {
      const p = new URLSearchParams(searchParams.toString());
      const trimmedSearch = search.trim();
      if (trimmedSearch) p.set("q", trimmedSearch); else p.delete("q");
      p.delete("page"); p.delete("pageSize"); p.delete("format");
      for (const key of REMOVED_FILTER_PARAMS) p.delete(key);
      p.set("format", "json");
      const response = await fetch(`/api/registrations/export?${p.toString()}`);
      if (!response.ok) throw new Error("Could not prepare the PDF export.");
      const body = await response.json() as { rows: RegistrationRow[]; generatedAt?: string };
      setPrintJob({
        rows: body.rows ?? [],
        columns: selectedColumnDefs,
        filters: printFilterSummary(),
        generatedAt: body.generatedAt ?? new Date().toISOString(),
      });
      await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
      window.print();
      printTimer.current = window.setTimeout(() => { setPreparingPrint(false); setPrintJob(null); }, 800);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not prepare the PDF export.");
      setPreparingPrint(false);
      setPrintJob(null);
    }
  }

  const filterOptions = (key: string): string[] => {
    if (key === "ageGroup") return options.data?.ageGroups ?? [];
    if (key === "region") return options.data?.regions ?? [];
    return [];
  };

  const activeSort = current.sort ?? "fullName";
  const order = current.order ?? "asc";
  function apiSortKey(key: string): string { return key === "fullNameRaw" ? "fullName" : key === "contactRaw" ? "contactNumber" : key === "regionGroupRaw" ? "regionGroup" : key; }
  function toggleSort(sort: string) { const p = new URLSearchParams(searchParams.toString()); p.set("sort", sort); p.set("order", activeSort === sort && order === "asc" ? "desc" : "asc"); replaceWith(p); }
  function setSort(sort: string) { const p = new URLSearchParams(searchParams.toString()); p.set("sort", sort); p.set("order", "asc"); replaceWith(p); }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/registrations/${String(deleteTarget.id)}`, { method: "DELETE" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not delete registration.");
      toast.success(`${displayName(deleteTarget.fullNameRaw) || "Registration"} deleted.`);
      setDeleteTarget(null);
      if (rows.length === 1 && page > 1) goToPage(page - 1);
      await Promise.all([invalidateFor("edit", queryClient), queryClient.invalidateQueries({ queryKey: ["reports"] })]);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete registration.");
    } finally {
      setDeleting(false);
    }
  }
  function goToPage(nextPage: number) { const safe = Math.max(1, Math.min(pageCount, nextPage)); setParam("page", String(safe), false); }
  function setPageSize(value: string) { setParam("pageSize", value); }

  return (
    <>
    <div className="registration-screen mx-auto max-w-[1500px] space-y-4 px-1 py-2">
      <PageHeader
        eyebrow="Registration desk"
        title="Registrations"
        description="Search the full participant register, verify records, inspect attendance details and prepare filtered PDF exports."
        actions={<><Link href="/import" className="header-action-secondary">Import registrations</Link><a href={excelUrl} download aria-label={`Export filtered registrations to Excel (${total.toLocaleString()} matching)`} className="header-action-secondary"><Download className="h-4 w-4" />Export Excel</a><button type="button" onClick={() => void exportPdf()} disabled={preparingPrint} aria-label="Export filtered to PDF" className="header-action-primary disabled:opacity-70"><Download className="h-4 w-4" />Export PDF</button></>}
        meta={<><span>{total.toLocaleString()} matching records</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Name, category, membership, region and verification filters</span></>}
      />

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Registration view summary">
        <StatCard title="Matching registrations" value={total} icon={BookUser} hint="Across all pages" loading={query.isLoading} />
        <StatCard title="On this page" value={rows.length} icon={BookUser} hint={`${verifiedOnPage} verified shown`} loading={query.isLoading} />
        <StatCard title="Result window" value={rows.length} displayValue={`${shownFrom}–${shownTo}`} icon={BookUser} hint={`Page ${page} of ${pageCount}`} loading={query.isLoading} />
      </section>

      <div className="premium-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm font-semibold text-slate-950">Search &amp; refine</p><p className="mt-0.5 text-xs text-slate-500">Find any registration and narrow what you need.</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-1.5 text-xs font-semibold text-slate-500 sm:flex"><span className={`h-1.5 w-1.5 rounded-full bg-emerald-400 ${query.isFetching ? "animate-pulse" : ""}`} />{query.isFetching ? "Syncing…" : "Auto-updating · no reload needed"}</div>
            <button type="button" onClick={() => setShowColumnPicker((open) => !open)} aria-expanded={showColumnPicker} aria-controls="registration-column-picker" className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition sm:min-h-9 ${showColumnPicker ? "border-sky-300 bg-sky-100 text-sky-800" : "border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"}`}><Settings2 className="h-3.5 w-3.5" aria-hidden="true" />Columns ({selectedColumns.length})</button>
            {activeFilterCount > 0 && <button type="button" onClick={clearFilters} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 sm:min-h-9"><X className="h-3.5 w-3.5" aria-hidden="true" />Clear {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"}</button>}
            <a href={excelUrl} download aria-label={`Export filtered registrations to Excel (${total.toLocaleString()} matching)`} title="Download the currently filtered registrations as an Excel file" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 sm:min-h-9"><Download className="h-3.5 w-3.5" aria-hidden="true" />Export Excel</a>
            <button type="button" onClick={() => void exportPdf()} disabled={preparingPrint} aria-label={`Export filtered registrations to PDF (${total.toLocaleString()} matching)`} title="Download the currently filtered registrations as a premium PDF" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 transition hover:border-sky-300 hover:bg-sky-100 disabled:opacity-60 sm:min-h-9"><Download className="h-3.5 w-3.5" aria-hidden="true" />Export PDF{activeFilterCount > 0 ? ` (${total.toLocaleString()})` : ""}</button>
          </div>
        </div>
        <div className="grid gap-3 lg:grid-cols-4">
          <label className="relative lg:col-span-2"><span className="sr-only">Search registrations</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, contact number or email…" className="premium-input h-10 w-full pl-9 pr-3 text-sm" /></label>
          {filters.map(([key, label, staticOptions]) => { const keyString = String(key); return <label key={keyString} className="text-sm"><span className="sr-only">{label}</span><select value={current[keyString] ?? ""} onChange={(e) => setParam(keyString, e.target.value)} className="premium-input h-10 w-full px-3"><option value="">{label}</option>{(staticOptions ? [...staticOptions] : filterOptions(keyString).map((value) => [value, value] as const)).map(([value, text]) => <option key={String(value)} value={String(value)}>{String(text)}</option>)}</select></label>; })}
        </div>
        {showColumnPicker && (
          <div id="registration-column-picker" className="mt-3 rounded-xl border border-sky-100 bg-sky-50/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-800">Export columns</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Choose which columns appear in the exported PDF and Excel register.</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setSelectedColumns(ALL_COLUMN_KEYS)} className="inline-flex min-h-9 items-center rounded-lg border border-sky-200 bg-white px-2.5 text-[11px] font-bold text-sky-700 transition hover:bg-sky-50">All columns</button>
                <button type="button" onClick={() => setShowColumnPicker(false)} className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50">Done</button>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {columns.map(([key, label]) => {
                const checked = selectedColumns.includes(key);
                return (
                  <label key={key} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${checked ? "border-sky-300 bg-white text-sky-800 shadow-sm" : "border-slate-200 bg-white/70 text-slate-600 hover:border-sky-200"}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleColumn(key)} disabled={checked && selectedColumns.length === 1} className="h-4 w-4 accent-[var(--secondary)]" />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <MobileRegistrationCards
        rows={rows}
        sort={activeSort}
        order={order}
        onSort={setSort}
        onToggleOrder={() => toggleSort(activeSort)}
        loading={query.isLoading}
        error={query.isError}
        canDelete={canDelete}
        onDelete={(row) => { setDeleteError(null); setDeleteTarget(row); }}
      />

      <div className="executive-table-wrap hidden 2xl:block">
        <table className="executive-table min-w-[980px]">
          <thead><tr>{columns.map(([key, label]) => { const sortKey = apiSortKey(key); const active = activeSort === sortKey; return <th key={key} className="p-3 text-left" scope="col" aria-sort={active ? order === "asc" ? "ascending" : "descending" : "none"}><button type="button" onClick={() => toggleSort(sortKey)} className="inline-flex min-h-11 items-center gap-1.5 hover:text-slate-900">{label}<SortIcon active={active} order={order} /></button></th>; })}<th className="p-3 text-right" scope="col">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {!rows.length ? <tr><td colSpan={columns.length + 1} className="table-empty">{query.isLoading ? <LoaderCircle className="mx-auto h-5 w-5 animate-spin" /> : query.isError ? "Registrations could not be loaded." : "No registrations match these filters."}</td></tr> : rows.map((row) => { const name = displayName(row.fullNameRaw); const verified = verification(row.verificationStatus) === "VERIFIED"; return <tr key={String(row.id)} className="hover:bg-slate-50">
              <td className="cell-name whitespace-nowrap p-3"><span className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 align-middle text-[10px] font-bold text-white shadow-sm" aria-hidden="true">{initials(name)}</span><Link className="name-link align-middle font-semibold hover:underline" href={`/registrations/${row.id}`} title={name}>{name}</Link></td>
              <td className="p-3"><span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${genderTone(formatGender(row.gender))}`}>{formatGender(row.gender)}</span></td>
              <td className="p-3 text-slate-600">{cell(row.ageGroup)}</td>
              <td className="p-3 font-mono text-xs whitespace-nowrap">{cell(row.contactRaw)}</td>
              <td className="p-3 text-slate-600">{cell(row.regionGroupRaw)}</td>
              <td className="p-3 text-slate-700">{cell(row.departmentUnit)}</td>
              <td className="p-3"><span className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{cell(row.churchStatusRaw)}</span></td>
              <td className="p-3"><span className={`status-pill ${verified ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{verified ? "Verified" : "Pending"}</span></td>
              <td className="p-3 text-right whitespace-nowrap"><Link href={`/registrations/${row.id}`} className="executive-table-action">View Details</Link>{canDelete && <button type="button" onClick={() => { setDeleteError(null); setDeleteTarget(row); }} aria-label={`Delete ${name}`} title="Delete registration" className="ml-2 inline-flex min-h-11 items-center justify-center rounded-xl border border-red-200 bg-white px-3 py-2 text-red-700 shadow-sm transition hover:bg-red-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>}</td>
            </tr>; })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 rounded-[1.05rem] border border-[var(--border)] bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500" aria-live="polite">Showing <strong className="font-semibold text-slate-800">{shownFrom}</strong>–<strong className="font-semibold text-slate-800">{shownTo}</strong> of <strong className="font-semibold text-slate-800">{total}</strong> registration{total === 1 ? "" : "s"}</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">Rows<select value={String(pageSize)} onChange={(e) => setPageSize(e.target.value)} className="premium-input h-9 px-2 text-sm">{PAGE_SIZE_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <div className="flex items-center gap-1">
            <button type="button" title="First page" aria-label="First page" disabled={page <= 1} onClick={() => goToPage(1)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronsLeft className="h-4 w-4" /></button>
            <button type="button" title="Previous page" aria-label="Previous page" disabled={page <= 1} onClick={() => goToPage(page - 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
            <span className="min-w-[6.5rem] text-center text-sm font-semibold text-slate-700">Page {page} of {pageCount}</span>
            <button type="button" title="Next page" aria-label="Next page" disabled={page >= pageCount} onClick={() => goToPage(page + 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
            <button type="button" title="Last page" aria-label="Last page" disabled={page >= pageCount} onClick={() => goToPage(pageCount)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ChevronsRight className="h-4 w-4" /></button>
          </div>
        </div>
      </div>

      {canDelete && deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-3 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="delete-registration-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-[0_14px_30px_-14px_rgba(225,29,72,.65)]" aria-hidden="true"><Trash2 className="h-5 w-5" /></span>
            <h2 id="delete-registration-title" className="mt-3 text-lg font-bold tracking-[-0.02em] text-slate-950">Delete registration?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Permanently delete <strong className="font-semibold text-slate-800">{displayName(deleteTarget.fullNameRaw) || "this registration"}</strong> ({cell(deleteTarget.registrationCode, String(deleteTarget.id))}). This removes the registration and its verification history and cannot be undone.</p>
            {deleteError && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{deleteError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => { setDeleteTarget(null); setDeleteError(null); }} disabled={deleting} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60">Cancel</button>
              <button type="button" onClick={() => void confirmDelete()} disabled={deleting} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 px-4 text-sm font-bold text-white shadow-sm transition hover:brightness-105 disabled:opacity-60">{deleting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}Delete permanently</button>
            </div>
          </div>
        </div>
      )}
    </div>
    {printJob && <RegistrationPrintDocument data={printJob} />}
    {preparingPrint && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/70 backdrop-blur-sm print:hidden" role="status" aria-live="polite">
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xl"><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />Preparing PDF…</div>
      </div>
    )}
    </>
  );
}
