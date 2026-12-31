"use client";

import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Label, LabelList, Pie, PieChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { BadgeCheck, BarChart3, CalendarCheck, Droplets, Flame, ShieldCheck, TrendingDown, TrendingUp, UserCheck, UserPlus, Users } from "lucide-react";
import type {
  AgeGroupStat,
  AltarCallBreakdown,
  BaptismBreakdown,
  DailyCategoryVerification,
  DailyHeadcountGenderRow,
  DailyHighestHeadcount,
  DailyNonMemberCount,
  DayVerification,
  GroupCategoryBreakdown,
  GroupCategoryCell,
  HeadcountDay,
  HeadcountRange,
  HeadcountRanges,
  HeatmapCell,
  MembershipBreakdown,
  VerifiedSummary,
  VerificationHeatmap,
  VisitorsBreakdown,
} from "@/lib/reports";

export type ReportPrintData = {
  generatedAt: string;
  date: string;
  registeredTotal: number;
  verified: VerifiedSummary;
  dayVerified: DayVerification;
  heatmap: VerificationHeatmap;
  groupCategory: GroupCategoryBreakdown;
  dailyCategoryVerification: DailyCategoryVerification;
  dailyHeadcountGender: DailyHeadcountGenderRow[];
  headcountDay: HeadcountDay;
  headcountRanges: HeadcountRanges;
  dailyHighestHeadcount: DailyHighestHeadcount[];
  dailyNonMembers: DailyNonMemberCount[];
  altarCall: AltarCallBreakdown;
  visitors: VisitorsBreakdown;
  baptism: BaptismBreakdown;
  membership: MembershipBreakdown;
  ageGroups: AgeGroupStat[];
};

const EMPTY_CELL: HeatmapCell = { total: 0, male: 0, female: 0, other: 0 };
const TOTAL_PAGES = 6;
const CATEGORY_ORDER = ["ADULT", "YOUTH", "CHILDREN", "CAMPUS"] as const;
const CATEGORY_LABEL: Record<(typeof CATEGORY_ORDER)[number], string> = { ADULT: "Adult", YOUTH: "Youth", CHILDREN: "Children", CAMPUS: "Campus" };

function formatLongDate(key: string): string {
  const date = new Date(`${key}T00:00:00`);
  return Number.isNaN(date.getTime()) ? key : new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" }).format(date);
}
function formatShortDate(key: string): string {
  const date = new Date(`${key}T00:00:00`);
  return Number.isNaN(date.getTime()) ? key : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date);
}
function formatGenerated(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}
function share(part: number, total: number): number {
  return total ? Math.round((part / total) * 1000) / 10 : 0;
}
function heatCellStyle(count: number, max: number): React.CSSProperties {
  if (!count) return { backgroundColor: "#f1f5f9", color: "#94a3b8" };
  const ratio = max ? count / max : 0;
  const strength = Math.round(16 + ratio * 76);
  return { backgroundColor: `color-mix(in srgb, var(--secondary) ${strength}%, white)`, color: ratio > 0.5 ? "#ffffff" : "#0b1f3a" };
}

function PrintCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[14px] border border-[#dbe7f4] bg-white shadow-[0_12px_30px_-24px_rgba(15,31,51,.4)] ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" />
      {children}
    </div>
  );
}

function PrintSectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-2 flex items-center gap-2.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#0b1f3a] to-[#1d4ed8] text-white" aria-hidden="true"><BarChart3 className="h-3.5 w-3.5" /></span>
      <div className="min-w-0">
        <h2 className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-900">{title}</h2>
        <p className="text-[9px] leading-tight text-slate-500">{subtitle}</p>
      </div>
      <span aria-hidden="true" className="ml-1 h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
    </div>
  );
}

function GenderTiles({ male, female, total }: { male: number; female: number; total: number }) {
  const malePct = share(male, total);
  const femalePct = share(female, total);
  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="rounded-lg border border-blue-100 bg-blue-50/60 px-2.5 py-2">
        <p className="text-[7.5px] font-bold uppercase tracking-[0.12em] text-blue-600">Male</p>
        <p className="mt-0.5 flex items-baseline gap-1.5"><span className="text-[17px] font-black leading-none tabular-nums text-slate-950">{male.toLocaleString()}</span><span className="text-[8px] font-bold text-blue-500">{malePct}%</span></p>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-blue-100"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-600" style={{ width: `${malePct}%` }} /></div>
      </div>
      <div className="rounded-lg border border-rose-100 bg-rose-50/60 px-2.5 py-2">
        <p className="text-[7.5px] font-bold uppercase tracking-[0.12em] text-rose-600">Female</p>
        <p className="mt-0.5 flex items-baseline gap-1.5"><span className="text-[17px] font-black leading-none tabular-nums text-slate-950">{female.toLocaleString()}</span><span className="text-[8px] font-bold text-rose-500">{femalePct}%</span></p>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-rose-100"><div className="h-full rounded-full bg-gradient-to-r from-rose-400 to-rose-500" style={{ width: `${femalePct}%` }} /></div>
      </div>
    </div>
  );
}

function EmptyBlock({ message }: { message: string }) {
  return (
    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-[10px] leading-relaxed text-slate-500">{message}</div>
  );
}

function RunningHeader({ date, generatedAt, page }: { date: string; generatedAt: string; page: number }) {
  return (
    <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white p-0.5"><img src="/deeper-life-bible-church-logo.jpg" alt="Deeper Life Bible Church logo" width={28} height={28} className="h-full w-full object-contain" /></span>
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-900">December 2026 Retreat · Executive Report</p>
          <p className="text-[8px] font-medium text-slate-400">Report day: {formatLongDate(date)} · Generated {formatGenerated(generatedAt)}</p>
        </div>
      </div>
      <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[8.5px] font-bold uppercase tracking-[0.1em] text-sky-700">Page {page} of {TOTAL_PAGES}</span>
    </div>
  );
}

function SheetFooter({ page }: { page: number }) {
  return (
    <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-2 text-[8px] font-medium text-slate-400">
      <span>Deeper Life Bible Church · December 2026 Retreat · Confidential — for internal leadership review</span>
      <span>Page {page} of {TOTAL_PAGES}</span>
    </div>
  );
}

function HeatTile({ cell, max }: { cell: HeatmapCell; max: number }) {
  const count = cell.total;
  const dark = count > 0 && max > 0 && count / max > 0.5;
  const genderTotal = Math.max(1, cell.male + cell.female + cell.other);
  return (
    <div className="flex h-full min-h-[34px] w-full flex-col items-center justify-center rounded-[9px] px-1 py-1 text-center" style={heatCellStyle(count, max)}>
      {count ? (
        <>
          <span className={`text-[13px] font-black leading-none tabular-nums ${dark ? "text-white" : "text-[#0b1f3a]"}`}>{count}</span>
          <span className={`mt-0.5 flex items-center gap-1 text-[8px] font-bold tabular-nums ${dark ? "text-white/90" : "text-slate-600"}`}>M{cell.male} / F{cell.female}</span>
          <span className={`mt-1 flex h-[3px] w-full max-w-[34px] overflow-hidden rounded-full ${dark ? "bg-white/25" : "bg-slate-200"}`} aria-hidden="true">
            {cell.male > 0 && <span className={`h-full ${dark ? "bg-sky-200" : "bg-sky-500"}`} style={{ width: `${(cell.male / genderTotal) * 100}%` }} />}
            {cell.female > 0 && <span className={`h-full ${dark ? "bg-rose-200" : "bg-rose-500"}`} style={{ width: `${(cell.female / genderTotal) * 100}%` }} />}
          </span>
        </>
      ) : <span className="text-[11px] font-medium text-slate-300">·</span>}
    </div>
  );
}

function GroupCategoryTile({ cell, max }: { cell: GroupCategoryCell; max: number }) {
  const count = cell.total;
  const dark = count > 0 && max > 0 && count / max > 0.5;
  const genderTotal = Math.max(1, cell.male + cell.female + cell.other);
  return (
    <div className="flex h-full min-h-[46px] w-full flex-col items-center justify-center rounded-[9px] px-1 py-1 text-center" style={heatCellStyle(count, max)}>
      {count ? (
        <>
          <span className={`text-[14px] font-black leading-none tabular-nums ${dark ? "text-white" : "text-[#0b1f3a]"}`}>{count.toLocaleString()}</span>
          <span className={`mt-0.5 flex items-center gap-1 text-[8px] font-bold tabular-nums ${dark ? "text-white/90" : "text-slate-600"}`}>
            <span className={dark ? "text-sky-100" : "text-sky-700"}>M{cell.male}</span>
            <span className={dark ? "text-white/35" : "text-slate-300"}>/</span>
            <span className={dark ? "text-rose-100" : "text-rose-600"}>F{cell.female}</span>
          </span>
          <span className={`mt-1 flex h-[3px] w-full max-w-[38px] overflow-hidden rounded-full ${dark ? "bg-white/25" : "bg-slate-200"}`} aria-hidden="true">
            {cell.male > 0 && <span className={`h-full ${dark ? "bg-sky-200" : "bg-sky-500"}`} style={{ width: `${(cell.male / genderTotal) * 100}%` }} />}
            {cell.female > 0 && <span className={`h-full ${dark ? "bg-rose-200" : "bg-rose-500"}`} style={{ width: `${(cell.female / genderTotal) * 100}%` }} />}
          </span>
        </>
      ) : <span className="text-[11px] font-medium text-slate-300">·</span>}
    </div>
  );
}

function GenderShareTile({ count, total, tone }: { count: number; total: number; tone: "sky" | "rose" }) {
  const pct = share(count, total);
  return (
    <div className={`flex h-full min-h-[44px] w-full flex-col items-center justify-center rounded-[9px] border px-1 py-1 text-center ${tone === "sky" ? "border-blue-100 bg-gradient-to-b from-blue-50/80 to-white" : "border-rose-100 bg-gradient-to-b from-rose-50/80 to-white"}`}>
      <span className={`text-[13px] font-black leading-none tabular-nums ${tone === "sky" ? "text-sky-700" : "text-rose-600"}`}>{count.toLocaleString()}</span>
      <span className="mt-0.5 text-[7.5px] font-bold tabular-nums text-slate-500">{pct}%</span>
      <span className={`mt-1 flex h-[3px] w-full max-w-[38px] overflow-hidden rounded-full bg-slate-200`} aria-hidden="true">
        <span className={`h-full ${tone === "sky" ? "bg-sky-500" : "bg-rose-500"}`} style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}

export function ReportPrintDocument({ report, date }: { report: ReportPrintData; date: string }) {
  const { verified, dayVerified, heatmap, groupCategory, dailyCategoryVerification, dailyHeadcountGender, headcountDay, headcountRanges, altarCall, visitors, baptism, membership, ageGroups, registeredTotal, dailyHighestHeadcount, dailyNonMembers } = report;
  const verifiedPct = share(verified.total, registeredTotal);
  const dailyVerified = heatmap.days.map((day) => {
    const cell = heatmap.dayTotals[day] ?? EMPTY_CELL;
    return { date: day, name: formatShortDate(day), total: cell.total, male: cell.male, female: cell.female };
  });
  const dailyVerifiedTotal = dailyVerified.reduce((sum, row) => sum + row.total, 0);
  const dailyVerifiedPeak = dailyVerified.reduce<typeof dailyVerified[number] | null>((best, row) => (!best || row.total > best.total ? row : best), null);
  const dailyHeadcount = dailyHighestHeadcount.map((day) => ({
    date: day.date, name: day.dayLabel, total: day.total,
    adult: day.byCategory.ADULT.total, youth: day.byCategory.YOUTH.total, children: day.byCategory.CHILDREN.total, campus: day.byCategory.CAMPUS.total,
  }));
  const hasDailyHeadcount = dailyHeadcount.some((day) => day.total > 0);
  const peakHeadcount = dailyHeadcount.reduce<typeof dailyHeadcount[number] | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const nonMemberDaily = dailyNonMembers.map((day) => ({ date: day.date, name: formatShortDate(day.date), total: day.total }));
  const nonMemberDailyTotal = nonMemberDaily.reduce((sum, day) => sum + day.total, 0);
  const nonMemberDailyPeak = nonMemberDaily.reduce<typeof nonMemberDaily[number] | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const hasNonMemberDaily = nonMemberDailyTotal > 0;
  const convertVisitorDays = [...new Set([...altarCall.byDay.map((d) => d.date), ...visitors.byDay.map((d) => d.date)])]
    .sort()
    .map((date) => ({
      date,
      converts: altarCall.byDay.find((d) => d.date === date) ?? { date, male: 0, female: 0, total: 0 },
      visitors: visitors.byDay.find((d) => d.date === date) ?? { date, male: 0, female: 0, total: 0 },
    }));
  const peakConvertDay = altarCall.byDay.reduce<(typeof altarCall.byDay)[number] | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const peakVisitorDay = visitors.byDay.reduce<(typeof visitors.byDay)[number] | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const peakDailyVerificationDay = dailyCategoryVerification.days.reduce<typeof dailyCategoryVerification.days[number] | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const peakHeadcountGenderDay = dailyHeadcountGender.reduce<DailyHeadcountGenderRow | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const headcountGenderTotals = dailyHeadcountGender.reduce((totals, row) => {
    totals.male += row.male;
    totals.female += row.female;
    totals.total += row.total;
    for (const key of CATEGORY_ORDER) totals.byCategory[key] += row.byCategory[key].total;
    return totals;
  }, { male: 0, female: 0, total: 0, byCategory: { ADULT: 0, YOUTH: 0, CHILDREN: 0, CAMPUS: 0 } as Record<(typeof CATEGORY_ORDER)[number], number> });
  const headcountData = CATEGORY_ORDER.map((key) => {
    const range: HeadcountRange = headcountRanges[key];
    return { name: CATEGORY_LABEL[key], min: range?.min ?? 0, max: range?.max ?? 0, minDate: range?.minDate ?? "", maxDate: range?.maxDate ?? "", hasData: Boolean(range) };
  });
  const hasHeadcount = headcountData.some((row) => row.hasData);
  const membershipData = [
    { name: "Members", value: membership.members, fill: "var(--secondary)" },
    { name: "Non-Members", value: membership.nonMembers, fill: "var(--color-amber-500)" },
  ].filter((entry) => entry.value > 0);
  const maxAgeCount = Math.max(1, ...ageGroups.map((group) => group.count));

  const peakVerifiedDay = heatmap.days.reduce<{ day: string; total: number; male: number; female: number } | null>((best, day) => {
    const cell = heatmap.dayTotals[day] ?? EMPTY_CELL;
    return !best || cell.total > best.total ? { day, total: cell.total, male: cell.male, female: cell.female } : best;
  }, null);
  const topGroup = heatmap.groups[0] ?? null;
  const topGroupDays = topGroup ? heatmap.days.filter((day) => (topGroup.cells[day]?.total ?? 0) > 0).length : 0;
  const topAgeGroup = ageGroups[0] ?? null;
  const insights: { label: string; headline: string; detail: string }[] = [
    {
      label: "Verification",
      headline: `${verified.total.toLocaleString()} verified`,
      detail: `${verifiedPct}% of ${registeredTotal.toLocaleString()} registered · ${verified.male.toLocaleString()} male / ${verified.female.toLocaleString()} female`,
    },
    {
      label: "Peak verification day",
      headline: peakVerifiedDay && peakVerifiedDay.total > 0 ? `${peakVerifiedDay.total.toLocaleString()} on ${formatShortDate(peakVerifiedDay.day)}` : "Not yet recorded",
      detail: peakVerifiedDay && peakVerifiedDay.total > 0 ? `${formatLongDate(peakVerifiedDay.day)} · ${peakVerifiedDay.male} male / ${peakVerifiedDay.female} female` : "No verification activity recorded yet.",
    },
    {
      label: "Leading group",
      headline: topGroup ? topGroup.name : "Not yet recorded",
      detail: topGroup ? `${topGroup.total.toLocaleString()} verified across ${topGroupDays} active day${topGroupDays === 1 ? "" : "s"} · ${topGroup.male} male / ${topGroup.female} female` : "No group activity recorded yet.",
    },
    {
      label: "Highest headcount",
      headline: peakHeadcount && hasDailyHeadcount ? `${peakHeadcount.total.toLocaleString()} on ${peakHeadcount.name}` : "Not yet recorded",
      detail: peakHeadcount && hasDailyHeadcount ? `${formatShortDate(peakHeadcount.date)} · Adult ${peakHeadcount.adult}, Youth ${peakHeadcount.youth}, Children ${peakHeadcount.children}, Campus ${peakHeadcount.campus}` : "No headcount entries recorded yet.",
    },
    {
      label: "Membership split",
      headline: membership.total ? `${share(membership.members, membership.total)}% Members` : "Not yet recorded",
      detail: membership.total ? `${membership.members.toLocaleString()} Members · ${membership.nonMembers.toLocaleString()} Non-Members of ${membership.total.toLocaleString()} verified` : "No verified attendees yet.",
    },
    {
      label: "Age & altar call",
      headline: topAgeGroup ? `${topAgeGroup.name} leads` : "Not yet recorded",
      detail: `${topAgeGroup ? `${topAgeGroup.count.toLocaleString()} verified (${topAgeGroup.percent}%) · ` : ""}${altarCall.total > 0 ? `${altarCall.total.toLocaleString()} converts (${altarCall.male}M / ${altarCall.female}F)` : "No converts recorded"}${visitors.total > 0 ? ` · ${visitors.total.toLocaleString()} visitors (${visitors.male}M / ${visitors.female}F)` : ""}`,
    },
  ];

  return (
    <div className="report-print-doc" aria-label="Printable report document">
      {/* PAGE 1 */}
      <section className="report-sheet">
        <div className="relative overflow-hidden rounded-[16px] bg-gradient-to-br from-[#0b1f3a] via-[#123a70] to-[#1d4ed8] px-6 py-5 text-white">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,.45)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.45)_1px,transparent_1px)] [background-size:34px_34px] [mask-image:linear-gradient(to_bottom_right,black,transparent_75%)]" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-[0_12px_24px_-14px_rgba(0,0,0,.6)]"><img src="/deeper-life-bible-church-logo.jpg" alt="Deeper Life Bible Church logo" width={48} height={48} className="h-full w-full object-contain" /></span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.2em] text-sky-200"><span className="h-1 w-1 rounded-full bg-sky-300" aria-hidden="true" />Executive report</p>
                <h1 className="mt-1 text-[27px] font-semibold leading-none tracking-[-0.035em]">December 2026 Retreat</h1>
              </div>
            </div>
            <div className="shrink-0 text-right text-[9px] font-medium leading-relaxed text-sky-100/80">
              <p>Report day: <strong className="font-semibold text-white">{formatLongDate(date)}</strong></p>
              <p>Generated {formatGenerated(report.generatedAt)}</p>
            </div>
          </div>
          <p className="relative mt-2.5 text-[10px] leading-relaxed text-sky-100/80">Executive overview of verification performance, daily attendance and peak headcount across every category.</p>
        </div>

        <div className="mt-3">
          <PrintSectionTitle title="Verification performance" subtitle="Confirmed attendees overall, by category and for the selected day" />
        </div>
        <div className="grid grid-cols-4 gap-3">
          <PrintCard className="col-span-2 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-slate-500">Total verified</p>
                <p className="mt-1 flex items-baseline gap-2"><span className="text-[34px] font-black leading-none tracking-[-0.04em] tabular-nums text-slate-950">{verified.total.toLocaleString()}</span><span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[8px] font-bold text-emerald-700">{verifiedPct}% of registered</span></p>
                <p className="mt-1 text-[9px] text-slate-500">{registeredTotal.toLocaleString()} total registrations on record</p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white" aria-hidden="true"><BadgeCheck className="h-4 w-4" /></span>
            </div>
            <div className="mt-3"><GenderTiles male={verified.male} female={verified.female} total={verified.total} /></div>
          </PrintCard>

          <PrintCard className="p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-slate-500">Verified on selected day</p>
                <p className="mt-1.5 text-[28px] font-black leading-none tracking-[-0.04em] tabular-nums text-slate-950">{dayVerified.total.toLocaleString()}</p>
                <p className="mt-1 text-[8.5px] font-semibold text-slate-500">{formatLongDate(date)}</p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white" aria-hidden="true"><CalendarCheck className="h-4 w-4" /></span>
            </div>
            <div className="mt-3"><GenderTiles male={dayVerified.male} female={dayVerified.female} total={dayVerified.total} /></div>
          </PrintCard>

          <PrintCard className="p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-slate-500">Highest daily headcount</p>
                <p className="mt-1.5 text-[28px] font-black leading-none tracking-[-0.04em] tabular-nums text-slate-950">{headcountDay.total.toLocaleString()}</p>
                <p className="mt-1 text-[8.5px] font-semibold text-slate-500">{formatLongDate(date)}</p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-sky-600 text-white" aria-hidden="true"><Users className="h-4 w-4" /></span>
            </div>
            <div className="mt-3"><GenderTiles male={headcountDay.male} female={headcountDay.female} total={headcountDay.total} /></div>
          </PrintCard>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-3">
          {CATEGORY_ORDER.map((key) => {
            const totals = verified.byCategory[key];
            return (
              <PrintCard key={key} className="p-3">
                <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-slate-500">{CATEGORY_LABEL[key]} verified</p>
                <p className="mt-1 text-[23px] font-black leading-none tracking-[-0.03em] tabular-nums text-slate-950">{totals.total.toLocaleString()}</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[8px] font-bold">
                  <span className="rounded-md border border-blue-100 bg-blue-50/70 px-2 py-1 text-blue-700">Male <strong className="float-right tabular-nums">{totals.male}</strong></span>
                  <span className="rounded-md border border-rose-100 bg-rose-50/70 px-2 py-1 text-rose-700">Female <strong className="float-right tabular-nums">{totals.female}</strong></span>
                </div>
              </PrintCard>
            );
          })}
        </div>

        <div className="mt-4">
          <PrintSectionTitle title="Daily performance" subtitle="Total verified attendees and highest daily headcount" />
        </div>
        <div className="grid flex-1 grid-cols-2 gap-3">
          <PrintCard className="flex flex-col p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Verified attendees by day</h3><p className="mt-0.5 text-[8.5px] text-slate-500">Total verified attendance recorded each day.</p></div>
              {dailyVerifiedTotal > 0 && <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[8px] font-bold text-emerald-700">Peak {dailyVerifiedPeak?.total.toLocaleString()} · {dailyVerifiedPeak ? formatShortDate(dailyVerifiedPeak.date) : "—"}</span>}
            </div>
            {dailyVerifiedTotal === 0 ? <div className="mt-2 flex flex-1"><EmptyBlock message="No verifications recorded yet." /></div> : (
              <>
                <div className="mt-1 min-h-0 flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyVerified} margin={{ top: 20, right: 8, left: -8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="pdfVerifiedBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--ring)" stopOpacity={0.95} /><stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.5} /></linearGradient>
                        <linearGradient id="pdfVerifiedPeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" /><stop offset="100%" stopColor="var(--secondary)" /></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }} tickLine={false} axisLine={false} tickMargin={6} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#64748b" }} tickLine={false} axisLine={false} width={34} />
                      <Bar dataKey="total" radius={[7, 7, 2, 2]} maxBarSize={54} isAnimationActive={false}>
                        {dailyVerified.map((entry) => <Cell key={entry.date} fill={dailyVerifiedPeak && entry.date === dailyVerifiedPeak.date ? "url(#pdfVerifiedPeak)" : "url(#pdfVerifiedBar)"} />)}
                        <LabelList dataKey="total" position="top" offset={6} fill="#0b1f3a" fontSize={10} fontWeight={800} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-1.5 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[8px] font-semibold text-slate-500">
                  <span>Daily average <strong className="text-slate-900">{Math.round(dailyVerifiedTotal / Math.max(1, dailyVerified.length)).toLocaleString()}</strong></span>
                  <span>Male <strong className="text-sky-700">{heatmap.totals.male}</strong> · Female <strong className="text-rose-600">{heatmap.totals.female}</strong></span>
                </div>
              </>
            )}
          </PrintCard>

          <PrintCard className="flex flex-col p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Highest daily headcount</h3><p className="mt-0.5 text-[8.5px] text-slate-500">Highest message per category, summed for each day.</p></div>
              {peakHeadcount && hasDailyHeadcount && <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[8px] font-bold text-sky-700">Peak {peakHeadcount.total.toLocaleString()} · {peakHeadcount.name}</span>}
            </div>
            {!hasDailyHeadcount ? <div className="mt-2 flex flex-1"><EmptyBlock message="No headcount entries recorded yet." /></div> : (
              <>
                <div className="mt-1 min-h-0 flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyHeadcount} margin={{ top: 20, right: 8, left: -8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="pdfHeadcountBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.95} /><stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.5} /></linearGradient>
                        <linearGradient id="pdfHeadcountPeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" /><stop offset="100%" stopColor="var(--secondary)" /></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }} tickLine={false} axisLine={false} tickMargin={6} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#64748b" }} tickLine={false} axisLine={false} width={34} />
                      <Bar dataKey="total" radius={[7, 7, 2, 2]} maxBarSize={54} isAnimationActive={false}>
                        {dailyHeadcount.map((entry) => <Cell key={entry.date} fill={peakHeadcount && entry.date === peakHeadcount.date ? "url(#pdfHeadcountPeak)" : "url(#pdfHeadcountBar)"} />)}
                        <LabelList dataKey="total" position="top" offset={6} fill="#0b1f3a" fontSize={10} fontWeight={800} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-1.5 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[8px] font-semibold text-slate-500">
                  <span>Peak day <strong className="text-slate-900">{peakHeadcount?.name ?? "—"}</strong></span>
                  <span>Recorded days <strong className="text-slate-900">{dailyHeadcount.length}</strong></span>
                </div>
              </>
            )}
          </PrintCard>
        </div>
        <SheetFooter page={1} />
      </section>

      {/* PAGE 2 */}
      <section className="report-sheet">
        <RunningHeader date={date} generatedAt={report.generatedAt} page={2} />
        <PrintSectionTitle title="Attendance depth" subtitle="Category min/max headcount, daily non-members and daily group verification matrix" />
        <div className="grid grid-cols-2 gap-3">
          <PrintCard className="flex flex-col p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Min &amp; max daily headcount by category</h3><p className="mt-0.5 text-[8.5px] text-slate-500">Each category&apos;s highest message per day, compared across recorded days.</p></div>
              <div className="flex shrink-0 items-center gap-1.5 text-[8px] font-bold"><span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-sky-700"><TrendingDown className="h-2.5 w-2.5" aria-hidden="true" />Min</span><span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-blue-700"><TrendingUp className="h-2.5 w-2.5" aria-hidden="true" />Max</span></div>
            </div>
            {!hasHeadcount ? <div className="mt-2 flex flex-1 items-center"><EmptyBlock message="No headcount entries recorded yet." /></div> : (
              <div className="mt-2 h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={headcountData} margin={{ top: 20, right: 6, left: -10, bottom: 0 }} barGap={4}>
                    <defs>
                      <linearGradient id="pdfMinBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.85} /><stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.35} /></linearGradient>
                      <linearGradient id="pdfMaxBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" /><stop offset="100%" stopColor="var(--secondary)" /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#64748b", fontWeight: 600 }} tickLine={false} axisLine={false} tickMargin={6} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 8.5, fill: "#64748b" }} tickLine={false} axisLine={false} width={32} />
                    <Bar dataKey="min" fill="url(#pdfMinBar)" radius={[6, 6, 2, 2]} maxBarSize={32} isAnimationActive={false}>
                      <LabelList dataKey="min" position="top" offset={4} fill="#64748b" fontSize={8} fontWeight={700} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                    </Bar>
                    <Bar dataKey="max" fill="url(#pdfMaxBar)" radius={[6, 6, 2, 2]} maxBarSize={32} isAnimationActive={false}>
                      <LabelList dataKey="max" position="top" offset={4} fill="#0b1f3a" fontSize={8} fontWeight={800} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </PrintCard>

          <PrintCard className="flex flex-col p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Daily number of non-members</h3><p className="mt-0.5 text-[8.5px] text-slate-500">Verified attendees with an explicit Non-member role, by verification day.</p></div>
              {hasNonMemberDaily && <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[8px] font-bold text-indigo-700">Total {nonMemberDailyTotal.toLocaleString()}</span>}
            </div>
            {!hasNonMemberDaily ? <div className="mt-2 flex flex-1 items-center"><EmptyBlock message="No verified non-members recorded yet." /></div> : (
              <div className="mt-2 h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={nonMemberDaily} margin={{ top: 20, right: 6, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="pdfNonMemberBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#818cf8" stopOpacity={0.95} /><stop offset="100%" stopColor="#4f46e5" stopOpacity={0.55} /></linearGradient>
                      <linearGradient id="pdfNonMemberPeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4f46e5" /><stop offset="100%" stopColor="#312e81" /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#64748b", fontWeight: 600 }} tickLine={false} axisLine={false} tickMargin={6} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 8.5, fill: "#64748b" }} tickLine={false} axisLine={false} width={32} />
                    <Bar dataKey="total" radius={[6, 6, 2, 2]} maxBarSize={32} isAnimationActive={false}>
                      {nonMemberDaily.map((entry) => <Cell key={entry.date} fill={nonMemberDailyPeak && entry.date === nonMemberDailyPeak.date ? "url(#pdfNonMemberPeak)" : "url(#pdfNonMemberBar)"} />)}
                      <LabelList dataKey="total" position="top" offset={4} fill="#4338ca" fontSize={8} fontWeight={800} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </PrintCard>
        </div>

        <PrintCard className="mt-3 flex min-h-0 flex-1 flex-col p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Group breakdown vs daily verification</h3>
              <p className="mt-0.5 text-[8.5px] text-slate-500">Verified attendees by group and day, with male and female split in every cell.</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[8px] font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/70 px-2 py-0.5 text-blue-700"><span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />Male {heatmap.totals.male}<span className="text-blue-200">·</span><span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" /><span className="text-rose-600">Female {heatmap.totals.female}</span></span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">peak {heatmap.maxCell}</span>
            </div>
          </div>
          {heatmap.days.length === 0 ? <div className="mt-2 flex flex-1"><EmptyBlock message="No verifications recorded yet." /></div> : (
            <div className="mt-2 min-h-0 flex-1">
              <table className="h-full w-full border-separate border-spacing-1" aria-label="Group by daily verification heatmap">
                <thead>
                  <tr>
                    <th scope="col" className="w-[21%] rounded-lg bg-slate-50 px-2.5 py-1.5 text-left text-[7.5px] font-bold uppercase tracking-[0.12em] text-slate-500">Group</th>
                    {heatmap.days.map((day) => {
                      const cell = heatmap.dayTotals[day] ?? EMPTY_CELL;
                      return <th key={day} scope="col" className="rounded-lg bg-slate-50 px-1.5 py-1.5 text-center"><span className="block text-[9px] font-bold uppercase tracking-[0.06em] text-slate-600">{formatShortDate(day)}</span><span className="mt-0.5 block text-[7.5px] font-semibold tabular-nums text-slate-400"><span className="text-sky-600">M{cell.male}</span> · <span className="text-rose-500">F{cell.female}</span></span></th>;
                    })}
                    <th scope="col" className="w-[9%] rounded-lg bg-slate-50 px-2 py-1.5 text-right text-[7.5px] font-bold uppercase tracking-[0.12em] text-slate-500">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {heatmap.groups.map((group) => (
                    <tr key={group.name}>
                      <th scope="row" className="rounded-lg border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-2.5 py-1.5 text-left align-middle">
                        <span className="block truncate text-[10px] font-bold leading-tight text-slate-900">{group.name}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-[7.5px] font-bold tabular-nums text-slate-500"><span className="text-sky-700">M {group.male}</span><span className="text-rose-600">F {group.female}</span></span>
                      </th>
                      {heatmap.days.map((day) => <td key={day} className="p-0 align-middle"><HeatTile cell={group.cells[day] ?? EMPTY_CELL} max={heatmap.maxCell} /></td>)}
                      <td className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-right align-middle"><span className="block text-[13px] font-black leading-none tabular-nums text-slate-950">{group.total.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-semibold text-slate-400">verified</span></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="rounded-lg bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-2.5 py-1.5 text-left"><span className="block text-[7.5px] font-bold uppercase tracking-[0.12em] text-sky-200">All groups</span><span className="mt-0.5 flex gap-2 text-[7.5px] font-bold tabular-nums text-white/85"><span className="text-sky-200">M {heatmap.totals.male}</span><span className="text-rose-200">F {heatmap.totals.female}</span></span></td>
                    {heatmap.days.map((day) => {
                      const cell = heatmap.dayTotals[day] ?? EMPTY_CELL;
                      return <td key={day} className="p-0"><div className="flex h-full min-h-[34px] flex-col items-center justify-center rounded-[9px] bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-1 py-1 text-center text-white"><span className="text-[13px] font-black leading-none tabular-nums">{cell.total}</span><span className="mt-0.5 text-[7.5px] font-bold tabular-nums text-white/80">M{cell.male} / F{cell.female}</span></div></td>;
                    })}
                    <td className="rounded-lg bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-2 py-1.5 text-right text-white"><span className="block text-[13px] font-black tabular-nums">{heatmap.totals.total.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-semibold text-sky-200">total</span></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </PrintCard>
        <SheetFooter page={2} />
      </section>

      {/* PAGE 3 */}
      <section className="report-sheet">
        <RunningHeader date={date} generatedAt={report.generatedAt} page={3} />
        <PrintSectionTitle title="Group verification by category" subtitle="Verified attendees for every group across Adult, Youth, Children and Campus with gender splits" />
        <div className="mb-3 grid grid-cols-4 gap-2">
          {CATEGORY_ORDER.map((key) => {
            const cell = groupCategory.byCategory[key];
            const genderTotal = Math.max(1, cell.male + cell.female + cell.other);
            return (
              <PrintCard key={key} className="p-2.5">
                <div className="flex items-center justify-between gap-1.5"><span className="text-[7.5px] font-black uppercase tracking-[0.12em] text-slate-500">{CATEGORY_LABEL[key]}</span><span className="rounded-full border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[7px] font-bold text-sky-700">{share(cell.total, groupCategory.totals.total)}%</span></div>
                <p className="mt-1 text-[20px] font-black leading-none tabular-nums tracking-[-0.03em] text-slate-950">{cell.total.toLocaleString()}</p>
                <p className="mt-1 flex items-center justify-between text-[7.5px] font-bold tabular-nums"><span className="text-sky-700">M {cell.male}</span><span className="text-rose-600">F {cell.female}</span></p>
                <div className="mt-1.5 flex h-[3px] overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                  <span className="bg-sky-500" style={{ width: `${(cell.male / genderTotal) * 100}%` }} />
                  <span className="bg-rose-500" style={{ width: `${(cell.female / genderTotal) * 100}%` }} />
                </div>
              </PrintCard>
            );
          })}
        </div>

        <PrintCard className="flex min-h-0 flex-1 flex-col p-3">
          <div className="mb-2 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Executive group × category matrix</h3>
              <p className="mt-0.5 text-[8.5px] text-slate-500">Each cell shows verified total with male and female split; colour intensity reflects relative cell size.</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[8px] font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/70 px-2 py-0.5 text-blue-700"><span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />Male {groupCategory.totals.male}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-100 bg-rose-50/70 px-2 py-0.5 text-rose-600"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />Female {groupCategory.totals.female}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{groupCategory.totals.total.toLocaleString()} verified</span>
            </div>
          </div>
          {groupCategory.groups.length === 0 ? <div className="flex flex-1"><EmptyBlock message="No verified attendees yet." /></div> : (
            <div className="min-h-0 flex-1">
              <table className="h-full w-full table-fixed border-separate border-spacing-1" aria-label="Verified group breakdown by category and gender">
                <colgroup>
                  <col className="w-[21%]" />
                  {CATEGORY_ORDER.map((key) => <col key={key} />)}
                  <col className="w-[14%]" />
                </colgroup>
                <thead>
                  <tr className="bg-[#0b1f3a] text-white">
                    <th scope="col" className="rounded-lg px-2 py-1.5 text-left text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Group</th>
                    {CATEGORY_ORDER.map((key) => <th key={key} scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">{CATEGORY_LABEL[key]}</th>)}
                    <th scope="col" className="rounded-lg px-1.5 py-1.5 text-right text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {groupCategory.groups.map((group) => (
                    <tr key={group.name}>
                      <th scope="row" className="rounded-lg border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-2.5 py-1.5 text-left align-middle">
                        <span className="block truncate text-[10px] font-bold leading-tight text-slate-900">{group.name}</span>
                        <span className="mt-0.5 flex gap-2 text-[7.5px] font-bold tabular-nums text-slate-500"><span className="text-sky-700">M {group.male}</span><span className="text-rose-600">F {group.female}</span></span>
                      </th>
                      {CATEGORY_ORDER.map((key) => <td key={key} className="p-0 align-middle"><GroupCategoryTile cell={group.byCategory[key]} max={groupCategory.maxCell} /></td>)}
                      <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-1.5 text-right align-middle text-white"><span className="block text-[13px] font-black leading-none tabular-nums">{group.total.toLocaleString()}</span><span className="mt-0.5 block text-[7.5px] font-bold tabular-nums text-sky-200">M{group.male} / F{group.female}</span></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="rounded-lg bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-2.5 py-1.5 text-left text-white"><span className="block text-[7.5px] font-bold uppercase tracking-[0.12em] text-sky-200">All groups</span><span className="mt-0.5 flex gap-2 text-[7.5px] font-bold tabular-nums text-white/85"><span className="text-sky-200">M {groupCategory.totals.male}</span><span className="text-rose-200">F {groupCategory.totals.female}</span></span></td>
                    {CATEGORY_ORDER.map((key) => {
                      const cell = groupCategory.byCategory[key];
                      return <td key={key} className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-1 py-1.5 text-center text-white"><span className="block text-[13px] font-black leading-none tabular-nums">{cell.total.toLocaleString()}</span><span className="mt-0.5 block text-[7.5px] font-bold tabular-nums text-sky-200">M{cell.male} / F{cell.female}</span></td>;
                    })}
                    <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-1.5 text-right text-white"><span className="block text-[13px] font-black tabular-nums">{groupCategory.totals.total.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-semibold text-sky-200">verified</span></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          {groupCategory.uncategorized > 0 && <p className="mt-1.5 text-[7px] text-slate-400">Group and overall totals include {groupCategory.uncategorized.toLocaleString()} verified record{groupCategory.uncategorized === 1 ? "" : "s"} outside the four category columns.</p>}
        </PrintCard>
        <SheetFooter page={3} />
      </section>

      {/* PAGE 4 */}
      <section className="report-sheet">
        <RunningHeader date={date} generatedAt={report.generatedAt} page={4} />
        <PrintSectionTitle title="Daily matrices" subtitle="Daily verification by category and daily headcount by gender" />

        <PrintCard className="mb-3 p-3">
          <div className="mb-1.5 flex items-start justify-between gap-2">
            <div><h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Daily verification by category</h3><p className="mt-0.5 text-[8.5px] text-slate-500">Verified attendees by day across Adult, Youth, Children and Campus, with gender splits.</p></div>
            {peakDailyVerificationDay && peakDailyVerificationDay.total > 0 && <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[8px] font-bold text-sky-700">Peak {peakDailyVerificationDay.total.toLocaleString()} · {formatShortDate(peakDailyVerificationDay.date)}</span>}
          </div>
          {dailyCategoryVerification.days.length === 0 ? <EmptyBlock message="No verified attendees yet." /> : (
            <table className="w-full table-fixed border-separate border-spacing-1" aria-label="Daily verification by category and gender matrix">
              <colgroup><col className="w-[15%]" />{CATEGORY_ORDER.map((key) => <col key={key} />)}<col className="w-[14%]" /></colgroup>
              <thead>
                <tr className="bg-[#0b1f3a] text-white">
                  <th scope="col" className="rounded-lg px-2 py-1.5 text-left text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Day</th>
                  {CATEGORY_ORDER.map((key) => <th key={key} scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">{CATEGORY_LABEL[key]}</th>)}
                  <th scope="col" className="rounded-lg px-1 py-1.5 text-right text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Total</th>
                </tr>
              </thead>
              <tbody>
                {dailyCategoryVerification.days.map((day) => (
                  <tr key={day.date}>
                    <th scope="row" className="rounded-lg border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-2 py-1 text-left align-middle"><span className="block text-[9.5px] font-bold text-slate-900">{formatShortDate(day.date)}</span><span className="mt-0.5 flex gap-1.5 text-[7px] font-bold tabular-nums text-slate-500"><span className="text-sky-700">M{day.male}</span><span className="text-rose-600">F{day.female}</span></span></th>
                    {CATEGORY_ORDER.map((key) => <td key={key} className="p-0 align-middle"><div className="min-h-[40px]"><GroupCategoryTile cell={day.byCategory[key]} max={dailyCategoryVerification.maxCell} /></div></td>)}
                    <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-1 text-right align-middle text-white"><span className="block text-[12px] font-black leading-none tabular-nums">{day.total.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-bold tabular-nums text-sky-200">M{day.male} / F{day.female}</span></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="rounded-lg bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-2 py-1 text-left text-white"><span className="block text-[7.5px] font-bold uppercase tracking-[0.1em] text-sky-200">All days</span><span className="mt-0.5 flex gap-1.5 text-[7px] font-bold tabular-nums text-white/85"><span className="text-sky-200">M{dailyCategoryVerification.totals.male}</span><span className="text-rose-200">F{dailyCategoryVerification.totals.female}</span></span></td>
                  {CATEGORY_ORDER.map((key) => {
                    const cell = dailyCategoryVerification.byCategory[key];
                    return <td key={key} className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-1 py-1 text-center text-white"><span className="block text-[12px] font-black leading-none tabular-nums">{cell.total.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-bold tabular-nums text-sky-200">M{cell.male} / F{cell.female}</span></td>;
                  })}
                  <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-1 text-right text-white"><span className="block text-[13px] font-black tabular-nums">{dailyCategoryVerification.totals.total.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-semibold text-sky-200">verified</span></td>
                </tr>
              </tfoot>
            </table>
          )}
        </PrintCard>

        <PrintCard className="flex min-h-0 flex-1 flex-col p-3">
          <div className="mb-1.5 flex items-start justify-between gap-2">
            <div><h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Daily headcount by gender</h3><p className="mt-0.5 text-[8.5px] text-slate-500">Highest message per category each day, summed into male and female headcount totals.</p></div>
            {peakHeadcountGenderDay && peakHeadcountGenderDay.total > 0 && <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[8px] font-bold text-sky-700">Peak {peakHeadcountGenderDay.total.toLocaleString()} · {peakHeadcountGenderDay.dayLabel}</span>}
          </div>
          {dailyHeadcountGender.length === 0 ? <div className="flex flex-1"><EmptyBlock message="No headcount entries recorded yet." /></div> : (
            <>
              <div className="min-h-0 flex-1">
                <table className="h-full w-full table-fixed border-separate border-spacing-1" aria-label="Daily headcount by gender and category matrix">
                  <colgroup><col className="w-[15%]" /><col /><col /><col className="w-[14%]" /><col className="w-[31%]" /></colgroup>
                  <thead>
                    <tr className="bg-[#0b1f3a] text-white">
                      <th scope="col" className="rounded-lg px-2 py-1.5 text-left text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Day</th>
                      <th scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Male</th>
                      <th scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Female</th>
                      <th scope="col" className="rounded-lg px-1 py-1.5 text-right text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Total</th>
                      <th scope="col" className="rounded-lg px-1.5 py-1.5 text-left text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Category mix</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyHeadcountGender.map((day) => (
                      <tr key={day.date}>
                        <th scope="row" className="rounded-lg border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-2 py-1 text-left align-middle"><span className="block text-[9.5px] font-bold text-slate-900">{day.dayLabel}</span><span className="mt-0.5 block text-[7px] font-semibold text-slate-500">{formatShortDate(day.date)}</span></th>
                        <td className="p-0 align-middle"><GenderShareTile count={day.male} total={day.total} tone="sky" /></td>
                        <td className="p-0 align-middle"><GenderShareTile count={day.female} total={day.total} tone="rose" /></td>
                        <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-1 text-right align-middle text-white"><span className="block text-[12px] font-black leading-none tabular-nums">{day.total.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-bold tabular-nums text-sky-200">M{day.male} / F{day.female}</span></td>
                        <td className="rounded-lg border border-slate-200 bg-slate-50/60 px-1.5 py-1 align-middle"><div className="grid grid-cols-4 gap-1">{CATEGORY_ORDER.map((key) => <div key={key} className="rounded-md border border-slate-200 bg-white px-1 py-0.5 text-center"><span className="block text-[6.5px] font-bold uppercase tracking-[0.04em] text-slate-400">{CATEGORY_LABEL[key]}</span><strong className="block text-[9px] font-black tabular-nums text-slate-900">{day.byCategory[key].total.toLocaleString()}</strong></div>)}</div></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td className="rounded-lg bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-2 py-1 text-left text-white"><span className="block text-[7.5px] font-bold uppercase tracking-[0.1em] text-sky-200">Daily peaks</span><span className="mt-0.5 block text-[7px] font-semibold text-sky-200/80">{dailyHeadcountGender.length} day{dailyHeadcountGender.length === 1 ? "" : "s"}</span></td>
                      <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-1 py-1 text-center text-white"><span className="block text-[12px] font-black tabular-nums">{headcountGenderTotals.male.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-semibold text-sky-200">male</span></td>
                      <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-1 py-1 text-center text-white"><span className="block text-[12px] font-black tabular-nums">{headcountGenderTotals.female.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-semibold text-sky-200">female</span></td>
                      <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-1 text-right text-white"><span className="block text-[13px] font-black tabular-nums">{headcountGenderTotals.total.toLocaleString()}</span><span className="mt-0.5 block text-[7px] font-semibold text-sky-200">total</span></td>
                      <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-1.5 py-1 text-white"><div className="grid grid-cols-4 gap-1">{CATEGORY_ORDER.map((key) => <div key={key} className="rounded-md bg-white/10 px-1 py-0.5 text-center"><span className="block text-[6.5px] font-bold uppercase text-sky-200">{CATEGORY_LABEL[key]}</span><strong className="block text-[9px] font-black tabular-nums">{headcountGenderTotals.byCategory[key].toLocaleString()}</strong></div>)}</div></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="mt-1.5 text-[7px] leading-relaxed text-slate-400">Each day: highest message headcount per category (repeated message numbers counted once), summed into the daily total — matching the Highest daily headcount chart.</p>
            </>
          )}
        </PrintCard>
        <SheetFooter page={4} />
      </section>

      {/* PAGE 5 */}
      <section className="report-sheet">
        <RunningHeader date={date} generatedAt={report.generatedAt} page={5} />
        <PrintSectionTitle title="Converts & visitors" subtitle="Daily altar call responses and visitor counts by gender, with category breakdown" />
        <div className="mb-3 grid grid-cols-4 gap-2">
          {[
            { label: "Total converts", value: altarCall.total, detail: `${altarCall.male}M / ${altarCall.female}F`, tone: "from-emerald-500 to-teal-600" },
            { label: "Total visitors", value: visitors.total, detail: `${visitors.male}M / ${visitors.female}F`, tone: "from-sky-500 to-blue-600" },
            { label: "Peak converts", value: peakConvertDay?.total ?? 0, detail: peakConvertDay ? formatShortDate(peakConvertDay.date) : "Not yet recorded", tone: "from-emerald-400 to-emerald-600" },
            { label: "Peak visitors", value: peakVisitorDay?.total ?? 0, detail: peakVisitorDay ? formatShortDate(peakVisitorDay.date) : "Not yet recorded", tone: "from-blue-400 to-blue-600" },
          ].map((item) => (
            <PrintCard key={item.label} className="p-2.5">
              <p className="text-[7px] font-bold uppercase tracking-[0.12em] text-slate-500">{item.label}</p>
              <p className="mt-1 flex items-baseline gap-2"><span className={`bg-gradient-to-r ${item.tone} bg-clip-text text-[20px] font-black leading-none tabular-nums text-transparent`}>{item.value.toLocaleString()}</span><span className="text-[7.5px] font-bold tabular-nums text-slate-500">{item.detail}</span></p>
            </PrintCard>
          ))}
        </div>

        <PrintCard className="mb-3 flex min-h-0 flex-1 flex-col p-3">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div><h3 className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-800">Daily converts &amp; visitors matrix</h3><p className="mt-0.5 text-[8.5px] text-slate-500">Male and female responses recorded with each headcount message, summed by day.</p></div>
            <div className="flex shrink-0 items-center gap-1.5 text-[8px] font-bold"><span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">Converts</span><span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-sky-700">Visitors</span></div>
          </div>
          {convertVisitorDays.length === 0 ? <div className="flex flex-1"><EmptyBlock message="No converts or visitors recorded yet." /></div> : (
            <div className="min-h-0 flex-1">
              <table className="h-full w-full table-fixed border-separate border-spacing-1" aria-label="Daily converts and visitors by gender matrix">
                <colgroup><col className="w-[14%]" />{["cM", "cF", "cT", "vM", "vF", "vT"].map((key) => <col key={key} />)}</colgroup>
                <thead>
                  <tr className="bg-[#0b1f3a] text-white">
                    <th scope="col" className="rounded-lg px-2 py-1.5 text-left text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Day</th>
                    <th scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-emerald-100">Conv. M</th>
                    <th scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-emerald-100">Conv. F</th>
                    <th scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-emerald-100">Conv. total</th>
                    <th scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Vis. M</th>
                    <th scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Vis. F</th>
                    <th scope="col" className="rounded-lg px-1 py-1.5 text-center text-[7.5px] font-black uppercase tracking-[0.12em] text-sky-100">Vis. total</th>
                  </tr>
                </thead>
                <tbody>
                  {convertVisitorDays.map((day) => (
                    <tr key={day.date}>
                      <th scope="row" className="rounded-lg border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-2 py-1.5 text-left align-middle"><span className="block text-[9.5px] font-bold text-slate-900">{formatShortDate(day.date)}</span><span className="mt-0.5 block text-[7px] font-semibold text-slate-400">{formatLongDate(day.date).split(",")[0]}</span></th>
                      <td className="rounded-lg border border-emerald-100 bg-emerald-50/50 px-1 py-1.5 text-center align-middle text-[12px] font-black tabular-nums text-sky-700">{day.converts.male}</td>
                      <td className="rounded-lg border border-emerald-100 bg-emerald-50/50 px-1 py-1.5 text-center align-middle text-[12px] font-black tabular-nums text-rose-600">{day.converts.female}</td>
                      <td className="rounded-lg bg-gradient-to-b from-[#065f46] to-[#0b1f3a] px-1 py-1.5 text-center align-middle text-[12px] font-black tabular-nums text-white">{day.converts.total}</td>
                      <td className="rounded-lg border border-sky-100 bg-sky-50/50 px-1 py-1.5 text-center align-middle text-[12px] font-black tabular-nums text-sky-700">{day.visitors.male}</td>
                      <td className="rounded-lg border border-sky-100 bg-sky-50/50 px-1 py-1.5 text-center align-middle text-[12px] font-black tabular-nums text-rose-600">{day.visitors.female}</td>
                      <td className="rounded-lg bg-gradient-to-b from-[#0b1f3a] to-[#1d4ed8] px-1 py-1.5 text-center align-middle text-[12px] font-black tabular-nums text-white">{day.visitors.total}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="rounded-lg bg-[#0b1f3a] px-2 py-1.5 text-left text-[7.5px] font-black uppercase tracking-[0.1em] text-sky-200">All days</td>
                    <td className="rounded-lg bg-[#0b1f3a] px-1 py-1.5 text-center text-[12px] font-black tabular-nums text-sky-200">{altarCall.male}</td>
                    <td className="rounded-lg bg-[#0b1f3a] px-1 py-1.5 text-center text-[12px] font-black tabular-nums text-rose-200">{altarCall.female}</td>
                    <td className="rounded-lg bg-[#0b1f3a] px-1 py-1.5 text-center text-[12px] font-black tabular-nums text-white">{altarCall.total}</td>
                    <td className="rounded-lg bg-[#0b1f3a] px-1 py-1.5 text-center text-[12px] font-black tabular-nums text-sky-200">{visitors.male}</td>
                    <td className="rounded-lg bg-[#0b1f3a] px-1 py-1.5 text-center text-[12px] font-black tabular-nums text-rose-200">{visitors.female}</td>
                    <td className="rounded-lg bg-[#0b1f3a] px-1 py-1.5 text-center text-[12px] font-black tabular-nums text-white">{visitors.total}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </PrintCard>

        <div className="grid grid-cols-2 gap-3">
          {[
            { title: "Converts by category", icon: Flame, breakdown: altarCall, tone: "text-emerald-600" },
            { title: "Visitors by category", icon: UserPlus, breakdown: visitors, tone: "text-sky-600" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <PrintCard key={item.title} className="p-3">
                <div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-[0.12em] text-slate-800"><Icon className={`h-3 w-3 ${item.tone}`} aria-hidden="true" />{item.title}</h3><span className="text-[8px] font-bold tabular-nums text-slate-500">{item.breakdown.total.toLocaleString()} total</span></div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {CATEGORY_ORDER.map((key) => {
                    const totals = item.breakdown.byCategory[key];
                    return <div key={key} className="rounded-md border border-slate-200 bg-slate-50/60 px-2 py-1.5"><p className="flex items-center justify-between text-[7.5px] font-bold uppercase tracking-[0.08em] text-slate-500">{CATEGORY_LABEL[key]}<span className="text-[9px] text-slate-900">{totals.total.toLocaleString()}</span></p><p className="mt-0.5 text-[7.5px] font-medium text-slate-500">M <strong className="text-blue-700">{totals.male}</strong> · F <strong className="text-rose-600">{totals.female}</strong></p></div>;
                  })}
                </div>
              </PrintCard>
            );
          })}
        </div>
        <SheetFooter page={5} />
      </section>

      {/* PAGE 6 */}
      <section className="report-sheet">
        <RunningHeader date={date} generatedAt={report.generatedAt} page={6} />
        <PrintSectionTitle title="Attendance & community" subtitle="Baptism breakdown, membership split, age groups and executive insights" />
        <PrintCard className="mb-3 p-3">
          <div className="flex items-start justify-between gap-2">
            <div><h3 className="flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-[0.12em] text-slate-800"><Droplets className="h-3 w-3 text-sky-600" aria-hidden="true" />Baptism breakdown</h3><p className="mt-0.5 text-[8px] text-slate-500">Male and female baptisms recorded for each category.</p></div>
            <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[8px] font-bold text-sky-700">{baptism.total.toLocaleString()} baptised</span>
          </div>
          {baptism.total === 0 ? (
            <div className="mt-2"><EmptyBlock message="No baptism counts recorded yet." /></div>
          ) : (
            <div className="mt-2 grid grid-cols-4 gap-2">
              {CATEGORY_ORDER.map((key) => {
                const totals = baptism.byCategory[key];
                return (
                  <div key={key} className="rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5">
                    <div className="flex items-center justify-between gap-1.5"><span className="text-[7.5px] font-bold uppercase tracking-[0.08em] text-slate-500">{CATEGORY_LABEL[key]}</span><strong className="text-[10px] font-black tabular-nums text-slate-950">{totals.total.toLocaleString()}</strong></div>
                    <p className="mt-0.5 flex items-center justify-between text-[7.5px] font-bold tabular-nums"><span className="text-sky-700">M {totals.male}</span><span className="text-rose-600">F {totals.female}</span></p>
                    <div className="mt-1 flex h-[3px] overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                      <div className="bg-sky-500" style={{ width: `${share(totals.male, totals.total)}%` }} />
                      <div className="bg-rose-500" style={{ width: `${share(totals.female, totals.total)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </PrintCard>
        <div className="mt-3 grid grid-cols-2 items-stretch gap-3">
          <PrintCard className="flex flex-col p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-[0.12em] text-slate-800"><Users className="h-3 w-3 text-sky-600" aria-hidden="true" />Members vs Non-Members</h3><p className="mt-0.5 text-[8px] leading-snug text-slate-500">All roles except Non-Member grouped as Members.</p></div>
              <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[8px] font-bold text-sky-700">{membership.total.toLocaleString()} verified</span>
            </div>
            {membership.total === 0 ? <div className="mt-2 flex flex-1"><EmptyBlock message="No verified attendees yet." /></div> : (
              <>
                <div className="mt-1 h-[160px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={membershipData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={44} outerRadius={68} paddingAngle={3} isAnimationActive={false}>
                        {membershipData.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                        <Label position="center" content={(props) => {
                          const viewBox = (props as { viewBox?: { cx?: number; cy?: number } }).viewBox;
                          const cx = viewBox?.cx ?? 0;
                          const cy = viewBox?.cy ?? 0;
                          return <g><text x={cx} y={cy - 5} textAnchor="middle" dominantBaseline="middle" fill="#64748b" fontSize={7} fontWeight={700} letterSpacing="0.12em">VERIFIED</text><text x={cx} y={cy + 8} textAnchor="middle" dominantBaseline="middle" fill="#0f172a" fontSize={17} fontWeight={800}>{membership.total.toLocaleString()}</text></g>;
                        }} />
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5"><span className="flex items-center gap-1.5 text-[9px] font-semibold text-slate-700"><span className="h-2 w-2 rounded-full bg-[var(--secondary)]" aria-hidden="true" />Members</span><span className="flex items-baseline gap-1.5 tabular-nums"><strong className="text-[12px] font-black text-slate-950">{membership.members.toLocaleString()}</strong><span className="text-[8px] font-semibold text-slate-400">{share(membership.members, membership.total)}%</span></span></div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5"><span className="flex items-center gap-1.5 text-[9px] font-semibold text-slate-700"><span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />Non-Members</span><span className="flex items-baseline gap-1.5 tabular-nums"><strong className="text-[12px] font-black text-slate-950">{membership.nonMembers.toLocaleString()}</strong><span className="text-[8px] font-semibold text-slate-400">{share(membership.nonMembers, membership.total)}%</span></span></div>
                </div>
                <p className="mt-auto pt-2 text-[7.5px] leading-relaxed text-slate-400">Members include every department/role; only explicit Non-Member entries are shown separately.</p>
              </>
            )}
          </PrintCard>

          <PrintCard className="flex flex-col p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-[0.12em] text-slate-800"><UserCheck className="h-3 w-3 text-emerald-600" aria-hidden="true" />Verification by age group</h3><p className="mt-0.5 text-[8px] leading-snug text-slate-500">Share of verified attendees in each age bracket.</p></div>
              <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[8px] font-bold text-sky-700">{verified.total.toLocaleString()} verified</span>
            </div>
            {ageGroups.length === 0 ? <div className="mt-2 flex flex-1"><EmptyBlock message="No verified attendees yet." /></div> : (
              <>
                <div className="mt-3 space-y-2.5">
                  {ageGroups.map((group) => (
                    <div key={group.name} className="grid grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-2">
                      <span className="truncate text-[8.5px] font-semibold text-slate-600">{group.name}</span>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600" style={{ width: `${Math.max(2, (group.count / maxAgeCount) * 100)}%` }} /></div>
                      <span className="flex min-w-[48px] items-baseline justify-end gap-1 text-[8.5px] tabular-nums"><strong className="font-bold text-slate-900">{group.count}</strong><span className="w-8 text-right text-[7.5px] font-semibold text-slate-400">{group.percent}%</span></span>
                    </div>
                  ))}
                </div>
                <div className="mt-auto flex items-start gap-1.5 rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-[7.5px] leading-relaxed text-slate-500"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" aria-hidden="true" /><span>Counts reflect current verified records only; reversals are removed immediately.</span></div>
              </>
            )}
          </PrintCard>
        </div>

        <PrintCard className="mt-3 flex min-h-0 flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#0b1f3a] to-[#1d4ed8] text-white" aria-hidden="true"><BarChart3 className="h-3.5 w-3.5" /></span>
              <div><h3 className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-900">Executive summary</h3><p className="text-[8px] text-slate-500">Key highlights derived directly from the current report data</p></div>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[8px] font-bold text-slate-500">{formatLongDate(date)}</span>
          </div>
          <div className="mt-3 grid flex-1 grid-cols-2 gap-2.5">
            {insights.map((insight) => (
              <div key={insight.label} className="flex flex-col justify-center rounded-lg border border-slate-200 border-l-[3px] border-l-sky-500 bg-gradient-to-br from-slate-50/80 to-white px-3.5 py-3">
                <p className="text-[7.5px] font-black uppercase tracking-[0.14em] text-sky-600">{insight.label}</p>
                <p className="mt-1 text-[17px] font-black leading-tight tracking-[-0.02em] text-slate-950">{insight.headline}</p>
                <p className="mt-1 text-[9px] font-medium leading-relaxed text-slate-500">{insight.detail}</p>
              </div>
            ))}
          </div>
        </PrintCard>
        <SheetFooter page={6} />
      </section>
    </div>
  );
}
