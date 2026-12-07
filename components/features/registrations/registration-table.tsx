"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, LoaderCircle, Search } from "lucide-react";

type RegistrationRow = { [key: string]: string | number | boolean | null };
type FilterOptions = { regions: string[]; districts: string[]; assemblies: string[]; ageGroups: string[]; churchStatuses: string[] };

const columns = [
  ["registrationCode", "Registration ID"], ["fullNameRaw", "Full Name"], ["gender", "Gender"], ["ageGroup", "Age Group"],
  ["contactRaw", "Contact Number"], ["whatsappRaw", "WhatsApp Number"], ["localAssemblyRaw", "Local Assembly"], ["districtRaw", "District"],
  ["regionGroupRaw", "Region/Group"], ["departmentUnit", "Department/Unit"], ["churchStatus", "Status"], ["verificationStatus", "Verification Status"], ["createdAt", "Registration Date"],
] as const;

const filters = [
  ["gender", "All genders", [["MALE", "Male"], ["FEMALE", "Female"], ["UNKNOWN", "Unknown"]]],
  ["ageGroup", "All age groups", null], ["region", "All regions", null], ["district", "All districts", null], ["assembly", "All assemblies", null], ["churchStatus", "All church statuses", null], ["verified", "Verification: all", [["verified", "Verified"], ["unverified", "Unverified"]]],
] as const;

export function RegistrationTable() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = Object.fromEntries(searchParams.entries());
  const queryString = searchParams.toString();
  const [search, setSearch] = useState(current.q ?? "");

  useEffect(() => { setSearch(current.q ?? ""); }, [current.q]);
  useEffect(() => {
    if (search === (current.q ?? "")) return; // mounting must preserve page + active filters
    const timer = window.setTimeout(() => { setParam("q", search); }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function setParam(key: string, value: string, resetPage = true) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value); else params.delete(key);
    if (resetPage) params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const query = useQuery({
    queryKey: [...queryKeys.registrations, queryString],
    queryFn: async () => { const r = await fetch(`/api/registrations?${queryString}`); if (!r.ok) throw new Error("Could not load registrations"); return r.json(); },
  });
  const options = useQuery({ queryKey: ["registration-filters"], queryFn: async () => { const r = await fetch("/api/registrations/filters"); return r.json() as Promise<FilterOptions>; } });

  const rows: RegistrationRow[] = query.data?.rows ?? [];
  const total: number = query.data?.total ?? 0;
  const page = Number(current.page ?? 1);
  const pageSize = Number(current.pageSize ?? 20);
  const exportUrl = `/api/registrations/export?${useMemo(() => { const p = new URLSearchParams(searchParams.toString()); p.delete("page"); p.delete("pageSize"); return p.toString(); }, [searchParams]).toString()}`;

  const filterOptions = (key: string): string[] => {
    if (key === "ageGroup") return options.data?.ageGroups ?? [];
    if (key === "region") return options.data?.regions ?? [];
    if (key === "district") return options.data?.districts ?? [];
    if (key === "assembly") return options.data?.assemblies ?? [];
    if (key === "churchStatus") return [["PASTOR_MINISTER","Pastor/Minister"],["CHURCH_WORKER","Church Worker"],["OTHER","Other"],["UNKNOWN","Unknown"]].map(([v]) => v);
    return [];
  };

  const activeSort = current.sort ?? "createdAt";
  const order = current.order ?? "desc";
  function toggleSort(sort: string) { const p = new URLSearchParams(searchParams.toString()); p.set("sort", sort); p.set("order", activeSort === sort && order === "asc" ? "desc" : "asc"); router.replace(`${pathname}?${p.toString()}`, { scroll: false }); }

  return (
    <div className="mx-auto max-w-[1500px] space-y-4 px-1 py-2">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight">Registrations</h1><p className="mt-1 text-sm text-slate-500">All registration details, verification and participant history.</p></div><div className="flex flex-wrap gap-2"><Link href="/import" className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold shadow-sm hover:bg-slate-50">Import registrations</Link><a href={exportUrl} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold shadow-sm hover:bg-slate-50"><Download className="h-4 w-4" />Export filtered to Excel</a></div></div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 lg:grid-cols-4">
          <label className="relative lg:col-span-2"><span className="sr-only">Search registrations</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, contact number or email…" className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm text-black" /></label>
          {filters.map(([key, label, staticOptions]) => { const keyString = String(key); return <label key={keyString} className="text-sm"><span className="sr-only">{label}</span><select value={current[keyString] ?? ""} onChange={(e) => setParam(keyString, e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-black"><option value="">{label}</option>{(staticOptions ? [...staticOptions] : filterOptions(keyString).map((value) => [value, value] as const)).map(([value, text]) => <option key={String(value)} value={String(value)}>{String(text)}</option>)}</select></label>; })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1500px] text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{columns.map(([key, label]) => <th key={key} className="p-3 text-left"><button type="button" onClick={() => toggleSort(key === "fullNameRaw" ? "fullName" : key === "contactRaw" ? "contactNumber" : key)} className="inline-flex min-h-11 items-center gap-1.5 hover:text-slate-900">{label}{activeSort === key ? order === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}</button></th>)}<th className="p-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{!rows.length ? <tr><td colSpan={14} className="p-10 text-center text-slate-500">{query.isLoading ? <LoaderCircle className="mx-auto h-5 w-5 animate-spin" /> : "No registrations match these filters."}</td></tr> : rows.map((row) => <tr key={String(row.id)} className="hover:bg-slate-50"><td className="p-3 font-mono text-xs font-semibold"><Link className="hover:underline" href={`/registrations/${row.id}`}>{String(row.registrationCode ?? row.id)}</Link></td><td className="p-3"><Link className="font-medium hover:underline" href={`/registrations/${row.id}`}>{String(row.fullNameRaw ?? "")}</Link></td><td className="p-3">{String(row.gender ?? "UNKNOWN")}</td><td className="p-3">{String(row.ageGroup ?? "—")}</td><td className="p-3 font-mono text-xs">{String(row.contactRaw ?? "—")}</td><td className="p-3 font-mono text-xs">{String(row.whatsappRaw ?? "—")}</td><td className="p-3">{String(row.localAssemblyRaw ?? "—")}</td><td className="p-3">{String(row.districtRaw ?? "—")}</td><td className="p-3">{String(row.regionGroupRaw ?? "—")}</td><td className="p-3">{String(row.departmentUnit ?? "—")}</td><td className="p-3">{String(row.churchStatus ?? "UNKNOWN")}</td><td className="p-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${row.verificationStatus === "VERIFIED" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{String(row.verificationStatus ?? "UNVERIFIED")}</span></td><td className="p-3 whitespace-nowrap text-slate-500">{row.createdAt ? new Date(String(row.createdAt)).toLocaleString() : row.submittedAtRaw ? String(row.submittedAtRaw) : "—"}</td><td className="p-3 text-right"><Link href={`/registrations/${row.id}`} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">View Details</Link></td></tr>)}</tbody></table>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-slate-500"><span>{total} registration{total === 1 ? "" : "s"}</span><div className="flex items-center gap-2"><button type="button" disabled={page <= 1} onClick={() => setParam("page", String(page - 1), false)} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">Previous</button><span>Page {page} of {Math.max(1, Math.ceil(total / pageSize))}</span><button type="button" disabled={page * pageSize >= total} onClick={() => setParam("page", String(page + 1), false)} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">Next</button></div></div>
    </div>
  );
}
