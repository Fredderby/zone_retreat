"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, LoaderCircle } from "lucide-react";
import { BarDistributionChart } from "@/components/features/dashboard/charts";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { queryKeys } from "@/lib/query/keys";
import type { AnalyticsReport } from "@/lib/analytics/breakdowns";

type FilterOptions = { regions: string[]; districts: string[]; ageGroups: string[] };
const keys = ["region", "district", "gender", "ageGroup", "intention"] as const;
type FilterKey = (typeof keys)[number];
const emptyFilters: Record<FilterKey, string> = { region: "", district: "", gender: "", ageGroup: "", intention: "" };
const labels: Record<FilterKey, string> = { region: "Region", district: "District", gender: "Gender", ageGroup: "Age group", intention: "Attendance intention" };

export function AnalyticsClient() {
  const [filters, setFilters] = useState(emptyFilters);
  const queryString = useMemo(() => { const p = new URLSearchParams(); for (const key of keys) if (filters[key]) p.set(key, filters[key]); return p.toString(); }, [filters]);
  const query = useQuery({ queryKey: [...queryKeys.analytics, queryString], queryFn: async () => { const r = await fetch(`/api/analytics?${queryString}`); if (!r.ok) throw new Error("Could not load analytics"); return r.json() as Promise<AnalyticsReport>; } });
  const options = useQuery({ queryKey: ["registration-filters"], queryFn: async () => { const r = await fetch("/api/registrations/filters"); return r.json() as Promise<FilterOptions>; } });

  const setFilter = (key: FilterKey, value: string) => setFilters((f) => ({ ...f, [key]: value }));
  const optionFor = (key: FilterKey): [string, string][] => {
    if (key === "gender") return [["MALE", "Male"], ["FEMALE", "Female"], ["UNKNOWN", "Unknown"]];
    if (key === "intention") return [["YES", "Full/Partial / Intending"], ["NO", "Not attending"], ["UNKNOWN", "Unknown"]];
    if (key === "region") return (options.data?.regions ?? []).map((v) => [v, v]);
    if (key === "district") return (options.data?.districts ?? []).map((v) => [v, v]);
    if (key === "ageGroup") return (options.data?.ageGroups ?? []).map((v) => [v, v]);
    return [];
  };

  const report = query.data;
  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-1 py-2">
      <PageHeader eyebrow="Insight studio" title="Analytics" description="Detailed distributions across every registration. Blank responses remain unclear, never assumed absent." actions={<a href={`/api/analytics/export?${queryString}`} className="header-action-primary"><Download className="h-4 w-4" />Download Excel report</a>} meta={<><span>{report?.total ?? 0} matching registrations</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>12 analytical views</span></>} />
      <div className="premium-card grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-5">{keys.map((key) => <label key={key} className="block text-sm"><span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{labels[key]}</span><select value={filters[key]} onChange={(e) => setFilter(key, e.target.value)} className="premium-input h-10 w-full px-3 text-sm"><option value="">All</option>{optionFor(key).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>)}</div>
      <div className="flex items-center justify-between px-1"><p className="text-sm font-semibold text-slate-700">{report?.total ?? 0} matching registrations</p>{query.isFetching && <LoaderCircle className="h-4 w-4 animate-spin text-[var(--secondary)]" />}</div>
      {query.isLoading ? <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)}</div> : !report?.sections.some((s) => s.rows.some((r) => r.value)) ? <div className="premium-card p-10 text-center text-sm text-slate-500">No registration data matches these filters.</div> : report.sections.map((item) => <section key={item.key} className="premium-card p-5"><div className="mb-4"><h2 className="mb-2 flex items-center gap-2 text-base font-semibold tracking-[-0.01em] text-slate-900"><span className="h-3 w-[2px] rounded-full bg-sky-500" />{item.title}</h2><p className="text-xs text-slate-500">{item.description}</p></div><BarDistributionChart title={item.title} data={item.rows} /><div className="executive-table-wrap mt-4"><table className="executive-table"><thead><tr><th className="text-left">Category</th><th className="text-right">Count</th><th className="text-right">%</th></tr></thead><tbody className="divide-y divide-slate-100">{item.rows.map((row, idx) => <tr key={row.name} style={{ animationDelay: `${idx * 20}ms` }}><td className="p-3 font-medium text-slate-900">{row.name}</td><td className="p-3 text-right font-semibold text-slate-900 tabular-nums">{row.value.toLocaleString()}</td><td className="p-3 text-right text-slate-500 tabular-nums">{report.total ? ((row.value / report.total) * 100).toFixed(1) : 0}%</td></tr>)}</tbody></table></div>{item.metrics && <dl className="mt-4 grid gap-3 rounded-xl bg-slate-50/50 p-4 sm:grid-cols-3">{Object.entries(item.metrics).map(([name, value]) => <div key={name} className="rounded-lg bg-white/70 p-3"><dt className="text-xs font-medium capitalize text-slate-500">{name.replaceAll(/([A-Z])/g, " $1")}</dt><dd className="mt-1 font-semibold text-slate-900">{value}</dd></div>)}</dl>}</section>)}
    </div>
  );
}
