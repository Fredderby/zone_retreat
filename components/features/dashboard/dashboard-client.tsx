"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, BookUser, CalendarCheck, Church, GitPullRequest, HeartPulse, House, Salad, UserCheck, UserX, Users, UtensilsCrossed } from "lucide-react";
import { BarDistributionChart, PieDistributionChart, TrendChart } from "./charts";
import { RecentRegistrations } from "./recent-registrations";
import { queryKeys } from "@/lib/query/keys";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "./stat-card";

type DashboardData = { summary: any; charts: any; recentRegistrations: any[] };

export function DashboardClient() {
  const query = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: async () => { const r = await fetch("/api/dashboard"); if (!r.ok) throw new Error("Could not load dashboard"); return r.json() as Promise<DashboardData>; },
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    placeholderData: (previousData) => previousData,
  });
  const summary = query.data?.summary ?? { total: 0, verified: 0, pendingVerification: 0, male: 0, female: 0, fullAttendance: 0, partialAttendance: 0, withDependants: 0, dietaryRequirements: 0, accommodationRequests: 0, assistanceRequests: 0, percentages: {} };
  const charts = query.data?.charts ?? { byRegion: [], byGender: [], byAgeGroup: [], byCategory: [], byAssembly: [], attendanceSplit: [], dailyTrend: [] };
  const recent = query.data?.recentRegistrations ?? [];
  const p = summary.percentages ?? {};

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-1 py-2">
      <PageHeader eyebrow="Command centre" title="December 2026 Retreat" description="Live registration, verification, dietary and welfare insights across the full retreat." actions={<span className="header-action-secondary"><span className={`h-1.5 w-1.5 rounded-full bg-emerald-400 ${query.isFetching ? "animate-pulse" : ""}`} />{query.isFetching ? "Updating" : "Live data"}</span>} meta={query.isLoading ? <span>Loading live totals…</span> : <><span>{summary.total.toLocaleString()} registered</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>{summary.verified.toLocaleString()} verified</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>{summary.pendingVerification.toLocaleString()} awaiting verification</span></>} />

      <section aria-labelledby="dashboard-metrics-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 id="dashboard-metrics-heading" className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500"><span className="h-3 w-[2px] rounded-full bg-gradient-to-b from-sky-500 to-blue-600" aria-hidden="true" />Key metrics</h2>
          <span className="text-[11px] font-medium text-slate-400">Live totals across every registration</span>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
          <StatCard title="Total Registrations" value={summary.total} icon={Users} loading={query.isLoading} />
          <StatCard title="Verified Attendees" value={summary.verified} icon={UserCheck} percentage={p.verified ?? 0} loading={query.isLoading} />
          <StatCard title="Pending Verification" value={summary.pendingVerification} icon={UserX} percentage={p.pendingVerification ?? 0} loading={query.isLoading} />
          <StatCard title="Male Registrations" value={summary.male} icon={BookUser} percentage={p.male ?? 0} loading={query.isLoading} />
          <StatCard title="Female Registrations" value={summary.female} icon={HeartPulse} percentage={p.female ?? 0} loading={query.isLoading} />
          <StatCard title="Full Retreat Attendance" value={summary.fullAttendance} icon={CalendarCheck} percentage={p.fullAttendance ?? 0} loading={query.isLoading} />
          <StatCard title="Partial Retreat Attendance" value={summary.partialAttendance} icon={GitPullRequest} percentage={p.partialAttendance ?? 0} loading={query.isLoading} />
          <StatCard title="Registrations with Dependants" value={summary.withDependants} icon={Users} percentage={p.withDependants ?? 0} loading={query.isLoading} />
          <StatCard title="Special Dietary Requirements" value={summary.dietaryRequirements} icon={Salad} percentage={p.dietaryRequirements ?? 0} loading={query.isLoading} />
          <StatCard title="Accommodation Requests" value={summary.accommodationRequests} icon={House} percentage={p.accommodationRequests ?? 0} loading={query.isLoading} />
          <StatCard title="Special Assistance Requests" value={summary.assistanceRequests} icon={BadgeCheck} percentage={p.assistanceRequests ?? 0} loading={query.isLoading} />
        </div>
      </section>

      <section aria-labelledby="dashboard-insights-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 id="dashboard-insights-heading" className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500"><span className="h-3 w-[2px] rounded-full bg-gradient-to-b from-sky-500 to-blue-600" aria-hidden="true" />Registration insights</h2>
          <span className="text-[11px] font-medium text-slate-400">Tap or hover any chart for exact figures</span>
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2"><BarDistributionChart title="Registrations by Region/Group" data={charts.byRegion} loading={query.isLoading} /></div>
          <div className="min-w-0"><PieDistributionChart title="Registrations by Gender" data={charts.byGender} loading={query.isLoading} /></div>
          <div className="min-w-0"><BarDistributionChart title="Registrations by Age Group" data={charts.byAgeGroup} loading={query.isLoading} /></div>
          <div className="min-w-0"><BarDistributionChart title="Registrations by Category" data={charts.byCategory} loading={query.isLoading} /></div>
          <div className="min-w-0"><PieDistributionChart title="Full versus Partial Attendance" data={charts.attendanceSplit} loading={query.isLoading} /></div>
          <div className="min-w-0 xl:col-span-3"><TrendChart title="Daily Registration Trends" data={charts.dailyTrend} loading={query.isLoading} /></div>
        </div>
      </section>

      <RecentRegistrations registrations={recent} loading={query.isLoading} />
    </div>
  );
}
