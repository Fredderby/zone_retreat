"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChartNoAxesColumn, Clock3, Download, LoaderCircle, Salad, Search, UserCheck, Users } from "lucide-react";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { dietLabel, type DietStatusDomain } from "@/lib/diet-labels";
import { queryKeys } from "@/lib/query/keys";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { PageHeader } from "@/components/layout/page-header";
import { DietDetail } from "./diet-detail";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState, type BadgeTone } from "@/components/features/common/mobile-cards";

type TriState = "NONE_REPORTED" | "REPORTED" | "UNKNOWN";
type DietRow = { id: string; registrationCode: string; fullNameRaw: string; contactRaw: string | null; gender: string; localAssemblyRaw: string | null; districtRaw: string | null; regionGroupRaw: string | null; allergiesStatus: TriState; allergensSpecified: string | null; avoidanceStatus: TriState; avoidancesRaw: string | null; avoidancesSpecified: string | null; accommodationStatus: TriState; accommodationDetails: string | null; assistanceStatus: TriState; assistanceDetails: string | null };
type Filters = { region: string; district: string; assembly: string; type: string };
const empty: Filters = { region: "", district: "", assembly: "", type: "" };

function Badge({ status, domain }: { status: TriState; domain: DietStatusDomain }) { const tone = status === "REPORTED" ? "bg-green-50 text-green-700" : status === "UNKNOWN" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"; return <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${tone}`}>{dietLabel(status, domain)}</span>; }

function initials(value: string): string { return value.trim().split(/\s+/).filter((part) => /[a-z0-9]/i.test(part)).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"; }

function statusBadge(status: TriState, domain: DietStatusDomain) { const tone: BadgeTone = status === "REPORTED" ? "emerald" : status === "UNKNOWN" ? "amber" : "slate"; return <MobileBadge tone={tone}>{dietLabel(status, domain)}</MobileBadge>; }

function welfare(status: TriState, detail: string | null, domain: DietStatusDomain) { return <>{statusBadge(status, domain)}{detail && <span className="mt-1 block break-words [overflow-wrap:anywhere]">{detail}</span>}</>; }

export function DietCards({ rows, expanded, onToggle, loading = false }: { rows: DietRow[]; expanded: string | null; onToggle: (id: string) => void; loading?: boolean }) {
  return (
    <MobileCardList label="Dietary requirements as cards">
      {loading ? <MobileCardState state="loading" message="Loading dietary data…" /> : !rows.length ? <MobileCardState state="empty" message="No matching registrations. Blank responses are shown as unclear, not as no requirements." /> : rows.map((row) => (
        <MobileCard
          key={row.id}
          title={row.fullNameRaw || "Unnamed registration"}
          subtitle={row.registrationCode || row.id}
          initials={initials(row.fullNameRaw)}
          fields={[
            { label: "Contact", value: row.contactRaw ?? "—", breakAll: true },
            { label: "Gender", value: row.gender },
            { label: "Local assembly", value: row.localAssemblyRaw ?? "—" },
            { label: "District", value: row.districtRaw ?? "—" },
            { label: "Region / group", value: row.regionGroupRaw ?? "—" },
            { label: "Food allergies", value: welfare(row.allergiesStatus, row.allergensSpecified, "allergies") },
            { label: "Foods to avoid", value: welfare(row.avoidanceStatus, row.avoidancesRaw || row.avoidancesSpecified, "avoidances") },
            { label: "Accommodation needs", value: welfare(row.accommodationStatus, row.accommodationDetails, "accommodation") },
            { label: "Special assistance", value: welfare(row.assistanceStatus, row.assistanceDetails, "assistance") },
          ]}
          actions={<button type="button" onClick={() => onToggle(row.id)} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:text-blue-700">{expanded === row.id ? "Hide" : "View Details"}</button>}
        />
      ))}
    </MobileCardList>
  );
}

export function DietTable() {
  const [search, setSearch] = useState(""); const [filters, setFilters] = useState(empty); const [page, setPage] = useState(1); const [expanded, setExpanded] = useState<string | null>(null); const pageSize = 30;
  const params = useMemo(() => { const p = new URLSearchParams({ page: String(page), pageSize: String(pageSize) }); if (search) p.set("q", search); for (const [key, value] of Object.entries(filters)) if (value) p.set(key, value); return p.toString(); }, [search, filters, page]);
  const query = useQuery({ queryKey: [...queryKeys.diet, params], queryFn: async () => { const r = await fetch(`/api/diet?${params}`); if (!r.ok) throw new Error("Could not load dietary data"); return r.json(); } });
  const rows: DietRow[] = query.data?.rows ?? []; const total = query.data?.total ?? 0; const summary = query.data?.summary ?? { foodAllergies: 0, dietaryRestrictions: 0, accommodationNeeds: 0, specialAssistance: 0 };
  const filterOptions = query.data?.filters ?? {}; // filters are populated below from shared registration filters
  const sharedFilters = useQuery({ queryKey: ["registration-filters"], queryFn: async () => { const r = await fetch("/api/registrations/filters"); return r.json(); } });
  const options = { regions: sharedFilters.data?.regions ?? filterOptions.regions ?? [], districts: sharedFilters.data?.districts ?? filterOptions.districts ?? [], assemblies: sharedFilters.data?.assemblies ?? filterOptions.assemblies ?? [] };
  const exportParams = new URLSearchParams(); if (search) exportParams.set("q", search); for (const [key, value] of Object.entries(filters)) if (value) exportParams.set(key, value);

  function setFilter(key: keyof Filters, value: string) { setPage(1); setFilters((f) => ({ ...f, [key]: value })); }

  return <div className="mx-auto max-w-[1600px] space-y-4 px-1 py-2">
    <PageHeader eyebrow="Catering & welfare" title="Special Diet" description="Food allergies, dietary restrictions, accommodation and assistance for catering and welfare teams." actions={<a href={`/api/diet/export?${exportParams.toString()}`} className="header-action-primary"><Download className="h-4 w-4" />Export to Excel</a>} meta={<><span>{total.toLocaleString()} participants</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Sensitive welfare data</span></>} />
    <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 px-4 py-3 text-[12px] leading-relaxed text-amber-900"><strong>Sensitive personal information.</strong> A blank or unclear answer is <em>not</em> confirmation that there are no allergies. “No reported dietary requirements”, “Dietary requirements reported” and “Response missing or unclear” are distinct.</div>

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard title="Participants reporting food allergies" value={summary.foodAllergies} icon={Salad} percentage={total ? Math.round((summary.foodAllergies / total) * 1000) / 10 : 0} hint="Of all participants" loading={query.isLoading} />
      <StatCard title="Participants with dietary restrictions" value={summary.dietaryRestrictions} icon={ChartNoAxesColumn} percentage={total ? Math.round((summary.dietaryRestrictions / total) * 1000) / 10 : 0} hint="Of all participants" loading={query.isLoading} />
      <StatCard title="Participants with accommodation needs" value={summary.accommodationNeeds} icon={Users} percentage={total ? Math.round((summary.accommodationNeeds / total) * 1000) / 10 : 0} hint="Of all participants" loading={query.isLoading} />
      <StatCard title="Participants requiring special assistance" value={summary.specialAssistance} icon={UserCheck} percentage={total ? Math.round((summary.specialAssistance / total) * 1000) / 10 : 0} hint="Of all participants" loading={query.isLoading} />
    </div>

    <div className="premium-card grid gap-3 p-4 lg:grid-cols-5"><label className="relative lg:col-span-2"><span className="sr-only">Search</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search name, registration ID or contact…" className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm text-black" /></label><select value={filters.region} onChange={(e) => setFilter("region", e.target.value)} className="h-10 rounded-lg border px-3"><option value="">All regions</option>{options.regions.map((v: string) => <option key={v} value={v}>{v}</option>)}</select><select value={filters.district} onChange={(e) => setFilter("district", e.target.value)} className="h-10 rounded-lg border px-3"><option value="">All districts</option>{options.districts.map((v: string) => <option key={v} value={v}>{v}</option>)}</select><select value={filters.assembly} onChange={(e) => setFilter("assembly", e.target.value)} className="h-10 rounded-lg border px-3"><option value="">All assemblies</option>{options.assemblies.map((v: string) => <option key={v} value={v}>{v}</option>)}</select><select value={filters.type} onChange={(e) => setFilter("type", e.target.value)} className="h-10 rounded-lg border px-3"><option value="">All registrations</option><option value="REPORTED">Any requirement reported</option><option value="UNKNOWN">Any response unclear</option><option value="NONE_REPORTED">No reported requirements</option><option value="food_allergies">Food allergies</option><option value="dietary_restrictions">Dietary restrictions</option><option value="accommodation">Accommodation needs</option><option value="assistance">Special assistance</option></select></div>

    <DietCards rows={rows} expanded={expanded} onToggle={(id) => setExpanded(expanded === id ? null : id)} loading={query.isLoading} />

    <div className="executive-table-wrap hidden 2xl:block"><table className="executive-table min-w-[1500px]"><thead><tr><th className="p-3 text-left">Full Name</th><th className="p-3 text-left">Contact Number</th><th className="p-3 text-left">Gender</th><th className="p-3 text-left">Local Assembly</th><th className="p-3 text-left">District</th><th className="p-3 text-left">Region/Group</th><th className="p-3 text-left">Food Allergies</th><th className="p-3 text-left">Specific Allergens</th><th className="p-3 text-left">Foods/Ingredients to Avoid</th><th className="p-3 text-left">Accommodation Needs</th><th className="p-3 text-left">Special Assistance</th><th className="p-3 text-right">Details</th></tr></thead><tbody className="divide-y divide-slate-100">{!rows.length ? <tr><td colSpan={12} className="p-8 text-center text-slate-500">{query.isLoading ? <LoaderCircle className="mx-auto h-5 w-5 animate-spin" /> : "No matching registrations. Blank responses are shown as unclear, not as no requirements."}</td></tr> : rows.map((row) => <tr key={row.id} className="hover:bg-slate-50"><td className="p-3 font-medium">{row.fullNameRaw}</td><td className="p-3 font-mono text-xs">{row.contactRaw ?? "—"}</td><td className="p-3">{row.gender}</td><td className="p-3">{row.localAssemblyRaw ?? "—"}</td><td className="p-3">{row.districtRaw ?? "—"}</td><td className="p-3">{row.regionGroupRaw ?? "—"}</td><td className="p-3"><Badge status={row.allergiesStatus} domain="allergies" /></td><td className="p-3 max-w-[220px] break-words">{row.allergensSpecified || <span className="text-slate-400">No detail / unclear</span>}</td><td className="p-3 max-w-[240px] break-words">{row.avoidancesRaw || row.avoidancesSpecified || <span className="text-slate-400">No detail / unclear</span>}</td><td className="p-3 max-w-[230px] break-words"><Badge status={row.accommodationStatus} domain="accommodation" />{row.accommodationDetails && <p className="mt-1 text-xs">{row.accommodationDetails}</p>}</td><td className="p-3 max-w-[230px] break-word"><Badge status={row.assistanceStatus} domain="assistance" />{row.assistanceDetails && <p className="mt-1 text-xs">{row.assistanceDetails}</p>}</td><td className="p-3 text-right"><button type="button" onClick={() => setExpanded(expanded === row.id ? null : row.id)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">{expanded === row.id ? "Hide" : "View Details"}</button></td></tr>)}</tbody></table></div>
    <Sheet open={expanded !== null} onOpenChange={(open: boolean) => { if (!open) setExpanded(null); }}><SheetContent side="right" className="w-full overflow-y-auto sm:max-w-3xl"><SheetTitle>Full registration details</SheetTitle>{expanded && <DietDetail id={expanded} />}</SheetContent></Sheet>
    <div className="flex items-center justify-between text-sm text-slate-500"><span>{total} matching</span><div className="flex gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><span>Page {page}</span><button type="button" disabled={page * pageSize >= total} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></div>
  </div>;
}
