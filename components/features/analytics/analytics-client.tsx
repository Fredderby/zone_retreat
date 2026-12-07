"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, LoaderCircle } from "lucide-react";
import { BarDistributionChart } from "@/components/features/dashboard/charts";
import { Skeleton } from "@/components/ui/skeleton";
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
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight">Analytics</h1><p className="mt-1 text-sm text-slate-500">Detailed breakdowns across every registration. Blank responses are shown as unclear, not absence.</p></div><a href={`/api/analytics/export?${queryString}`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0b1f3a] px-4 text-sm font-semibold text-white"><Download className="h-4 w-4" />Download Excel report</a></div>
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 lg:grid-cols-5">{keys.map((key) => <label key={key} className="block text-sm"><span className="mb-1.5 block font-medium text-slate-700">{labels[key]}</span><select value={filters[key]} onChange={(e) => setFilter(key, e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-black"><option value="">All</option>{optionFor(key).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>)}</div>
      <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-700">{report?.total ?? 0} matching registrations</p>{query.isFetching && <LoaderCircle className="h-4 w-4 animate-spin text-slate-500" />}</div>
      {query.isLoading ? <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)}</div> : !report?.sections.some((s) => s.rows.some((r) => r.value)) ? <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No registration data matches these filters.</div> : report.sections.map((item) => <section key={item.key} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4"><h2 className="text-base font-semibold">{item.title}</h2><p className="text-xs text-slate-500">{item.description}</p></div><BarDistributionChart title={item.title} data={item.rows} /><div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3 text-left">Category</th><th className="p-3 text-right">Count</th><th className="p-3 text-right">%</th></tr></thead><tbody className="divide-y divide-slate-100">{item.rows.map((row) => <tr key={row.name}><td className="p-3">{row.name}</td><td className="p-3 text-right font-semibold">{row.value}</td><td className="p-3 text-right text-slate-500">{report.total ? Math.round((row.value / report.total) * 1000) / 10 : 0}%</td></tr>)}</tbody></table></div>{item.metrics && <dl className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-3">{Object.entries(item.metrics).map(([name, value]) => <div key={name}><dt className="text-xs font-medium capitalize text-slate-500">{name.replaceAll(/([A-Z])/g, " $1")}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}</dl>}</section>)}
    </div>
  );
}
