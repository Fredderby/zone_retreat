"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, Label, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BadgeCheck, BarChart3, CalendarCheck, CalendarDays, Clock3, Download, Droplets, FileText, Flame, LayoutGrid, LoaderCircle, ShieldCheck, TrendingDown, TrendingUp, User, UserCheck, UserPlus, Users } from "lucide-react";
import { HEADCOUNT_CATEGORIES, type HeadcountCategory } from "@/lib/headcount-data";
import type { AgeGroupStat, AltarCallBreakdown, BaptismBreakdown, DailyCategoryVerification, DailyHeadcountGenderRow, DailyHighestHeadcount, DailyNonMemberCount, DayVerification, GroupCategoryBreakdown, GroupCategoryCell, HeadcountDay, HeadcountRange, HeadcountRanges, HeatmapCell, MembershipBreakdown, VerifiedSummary, VerificationHeatmap, VisitorsBreakdown } from "@/lib/reports";
import { REPORT_CATEGORIES } from "@/lib/reports";
import { ReportPrintDocument } from "@/components/features/reports/report-print-document";

/* Hallmark · genre: modern-minimal · macrostructure: Report · theme: project-blue · enrichment: none · contrast: pass (40–41) · responsive: pass (34, 49–53) */
/* Hallmark · pre-emit critique: P5 H5 E5 S5 R4 V4 */

type ReportData = {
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

const CATEGORY_STYLE: Record<HeadcountCategory, { bar: string; text: string; chip: string; glow: string }> = {
  ADULT: { bar: "from-sky-400 to-blue-600", text: "text-sky-700", chip: "border-sky-200 bg-sky-50 text-sky-700", glow: "from-sky-400/20" },
  YOUTH: { bar: "from-emerald-400 to-teal-600", text: "text-emerald-700", chip: "border-emerald-200 bg-emerald-50 text-emerald-700", glow: "from-emerald-400/20" },
  CHILDREN: { bar: "from-amber-400 to-orange-600", text: "text-amber-700", chip: "border-amber-200 bg-amber-50 text-amber-700", glow: "from-amber-400/20" },
  CAMPUS: { bar: "from-violet-400 to-purple-600", text: "text-violet-700", chip: "border-violet-200 bg-violet-50 text-violet-700", glow: "from-violet-400/20" },
};

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatLongDate(key: string): string {
  const date = new Date(`${key}T00:00:00`);
  if (Number.isNaN(date.getTime())) return key;
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" }).format(date);
}

function formatShortDate(key: string): string {
  const date = new Date(`${key}T00:00:00`);
  if (Number.isNaN(date.getTime())) return key;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date);
}

function formatGenerated(iso: string | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

function share(part: number, total: number): number {
  return total ? Math.round((part / total) * 1000) / 10 : 0;
}

function heatCellStyle(count: number, max: number): React.CSSProperties {
  if (!count) return { backgroundColor: "var(--muted)", color: "#94a3b8" };
  const ratio = max ? count / max : 0;
  const strength = Math.round(18 + ratio * 74);
  return {
    backgroundColor: `color-mix(in srgb, var(--secondary) ${strength}%, white)`,
    color: ratio > 0.55 ? "#ffffff" : "#0b1f3a",
  };
}

function isDarkHeatCell(count: number, max: number): boolean {
  return count > 0 && max > 0 && count / max > 0.5;
}

function HeatmapTile({ cell, max, name, day, compact = false }: { cell: HeatmapCell; max: number; name: string; day: string; compact?: boolean }) {
  const count = cell.total;
  const dark = isDarkHeatCell(count, max);
  const genderTotal = Math.max(1, cell.male + cell.female + cell.other);
  return (
    <div
      className={`report-heatmap-tile flex w-full flex-col items-center justify-center rounded-[1rem] text-center shadow-[inset_0_1px_0_rgba(255,255,255,.4)] ring-1 ring-inset ring-white/30 transition-transform duration-200 hover:-translate-y-0.5 ${compact ? "min-h-[54px] px-1 py-1.5" : "min-h-[68px] min-w-[86px] px-2 py-2.5"}`}
      style={heatCellStyle(count, max)}
      title={`${name} · ${formatShortDate(day)} · ${count} verified (${cell.male} male, ${cell.female} female)`}
    >
      {count ? (
        <>
          <span className={`font-black leading-none tabular-nums ${compact ? "text-[12px]" : "text-[18px]"} ${dark ? "text-white" : "text-[#0b1f3a]"}`}>{count}</span>
          <span className={`mt-1 flex items-center justify-center gap-1 font-bold tabular-nums ${compact ? "text-[7.5px]" : "text-[9px]"} ${dark ? "text-white/90" : "text-slate-600"}`}>
            <span className="inline-flex items-center gap-0.5"><span className={`${compact ? "h-1 w-1" : "h-1.5 w-1.5"} rounded-full ${dark ? "bg-sky-200" : "bg-sky-500"}`} aria-hidden="true" />M{cell.male}</span>
            <span className={`${dark ? "text-white/35" : "text-slate-300"}`} aria-hidden="true">/</span>
            <span className="inline-flex items-center gap-0.5"><span className={`${compact ? "h-1 w-1" : "h-1.5 w-1.5"} rounded-full ${dark ? "bg-rose-200" : "bg-rose-500"}`} aria-hidden="true" />F{cell.female}</span>
          </span>
          <span className={`mt-1.5 flex h-1 w-full ${compact ? "max-w-[32px]" : "max-w-[56px]"} overflow-hidden rounded-full ${dark ? "bg-white/25" : "bg-slate-200/80"}`} aria-hidden="true">
            {cell.male > 0 && <span className={`h-full ${dark ? "bg-sky-200" : "bg-sky-500"}`} style={{ width: `${(cell.male / genderTotal) * 100}%` }} />}
            {cell.female > 0 && <span className={`h-full ${dark ? "bg-rose-200" : "bg-rose-500"}`} style={{ width: `${(cell.female / genderTotal) * 100}%` }} />}
          </span>
        </>
      ) : <span className={`${compact ? "text-[12px]" : "text-[15px]"} font-medium text-slate-300`}>·</span>}
    </div>
  );
}

function GroupCategoryTile({ cell, max, compact = false }: { cell: GroupCategoryCell; max: number; compact?: boolean }) {
  const dark = isDarkHeatCell(cell.total, max);
  const genderTotal = Math.max(1, cell.male + cell.female + cell.other);
  return (
    <div className={`flex w-full flex-col items-center justify-center rounded-xl text-center ring-1 ring-inset ring-white/30 ${compact ? "min-h-[60px] px-1.5 py-1.5" : "min-h-[74px] px-2 py-2"}`} style={heatCellStyle(cell.total, max)}>
      {cell.total ? (
        <>
          <span className={`font-black leading-none tabular-nums ${compact ? "text-[15px]" : "text-[19px]"} ${dark ? "text-white" : "text-[#0b1f3a]"}`}>{cell.total.toLocaleString()}</span>
          <span className={`mt-1 flex items-center justify-center gap-1.5 font-bold tabular-nums ${compact ? "text-[8px]" : "text-[9px]"} ${dark ? "text-white/90" : "text-slate-600"}`}>
            <span className={`inline-flex items-center gap-0.5 ${dark ? "text-sky-100" : "text-sky-700"}`}><span className={`rounded-full ${dark ? "bg-sky-200" : "bg-sky-500"} ${compact ? "h-1 w-1" : "h-1.5 w-1.5"}`} aria-hidden="true" />M {cell.male}</span>
            <span className={dark ? "text-white/35" : "text-slate-300"} aria-hidden="true">/</span>
            <span className={`inline-flex items-center gap-0.5 ${dark ? "text-rose-100" : "text-rose-600"}`}><span className={`rounded-full ${dark ? "bg-rose-200" : "bg-rose-500"} ${compact ? "h-1 w-1" : "h-1.5 w-1.5"}`} aria-hidden="true" />F {cell.female}</span>
          </span>
          <span className={`mt-1.5 flex h-1 w-full overflow-hidden rounded-full ${dark ? "bg-white/25" : "bg-slate-200/80"} ${compact ? "max-w-[52px]" : "max-w-[70px]"}`} aria-hidden="true">
            {cell.male > 0 && <span className={`h-full ${dark ? "bg-sky-200" : "bg-sky-500"}`} style={{ width: `${(cell.male / genderTotal) * 100}%` }} />}
            {cell.female > 0 && <span className={`h-full ${dark ? "bg-rose-200" : "bg-rose-500"}`} style={{ width: `${(cell.female / genderTotal) * 100}%` }} />}
          </span>
        </>
      ) : <span className="text-[13px] font-medium text-slate-300">·</span>}
    </div>
  );
}

function GenderShareTile({ count, total, tone }: { count: number; total: number; tone: "sky" | "rose" }) {
  const pct = share(count, total);
  return (
    <div className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center ${tone === "sky" ? "border-blue-100 bg-gradient-to-b from-blue-50/80 to-white" : "border-rose-100 bg-gradient-to-b from-rose-50/80 to-white"}`}>
      <span className={`text-[17px] font-black leading-none tabular-nums ${tone === "sky" ? "text-sky-700" : "text-rose-600"}`}>{count.toLocaleString()}</span>
      <span className="mt-1 text-[8.5px] font-bold tabular-nums text-slate-500">{pct}% of day</span>
      <div className="mt-1.5 h-1.5 w-full max-w-[58px] overflow-hidden rounded-full bg-slate-200/80" aria-hidden="true"><div className={`h-full rounded-full ${tone === "sky" ? "bg-gradient-to-r from-sky-400 to-blue-600" : "bg-gradient-to-r from-rose-400 to-rose-500"}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

function SectionHeading({ id, icon: Icon, title, hint }: { id: string; icon: typeof BadgeCheck; title: string; hint: string }) {
  return (
    <div className="report-section-heading flex items-end gap-3 px-1">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0b1f3a] via-[#143a67] to-[#1d4ed8] text-white shadow-[0_16px_32px_-16px_rgba(11,31,58,.8)]" aria-hidden="true"><Icon className="h-4 w-4" /></span>
        <div className="min-w-0">
          <h2 id={id} className="text-[13px] font-black uppercase tracking-[0.16em] text-slate-900">{title}</h2>
          <p className="mt-1 text-[11px] font-medium leading-relaxed text-slate-500">{hint}</p>
        </div>
      </div>
      <span className="mb-2 hidden h-px min-w-8 flex-1 bg-gradient-to-r from-[var(--border)] to-transparent sm:block" aria-hidden="true" />
    </div>
  );
}

function ReportCard({ id, icon: Icon, title, subtitle, badge, children, className = "" }: { id: string; icon: typeof BadgeCheck; title: string; subtitle: string; badge?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`report-card report-avoid-break group relative overflow-hidden rounded-[1.5rem] border border-[var(--border)] bg-gradient-to-br from-white via-white to-[#f6faff] p-5 shadow-[0_28px_70px_-46px_rgba(15,31,51,.55)] sm:p-6 ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-sky-400/10 blur-3xl" />
      <div className="relative mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={id} className="flex items-center gap-2.5 text-[12px] font-bold uppercase tracking-[0.12em] text-slate-800">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,.7)]" aria-hidden="true"><Icon className="h-3.5 w-3.5" /></span>
            {title}
          </h3>
          <p className="mt-2 pl-[2.375rem] text-[11px] leading-relaxed text-slate-500">{subtitle}</p>
        </div>
        {badge && <div className="ml-auto shrink-0">{badge}</div>}
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}

function MaleFemaleTiles({ male, female, total }: { male: number; female: number; total: number }) {
  const malePct = share(male, total);
  const femalePct = share(female, total);
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50/80 to-white p-3">
        <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-blue-600"><User className="h-3 w-3" aria-hidden="true" />Male</p>
        <p className="mt-1.5 flex items-baseline gap-1.5"><span className="text-[1.45rem] font-black leading-none tabular-nums text-slate-950">{male.toLocaleString()}</span><span className="text-[10px] font-bold text-blue-500">{malePct}%</span></p>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-blue-100" aria-hidden="true"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-600" style={{ width: `${malePct}%` }} /></div>
      </div>
      <div className="rounded-xl border border-rose-100 bg-gradient-to-br from-rose-50/80 to-white p-3">
        <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-rose-600"><User className="h-3 w-3" aria-hidden="true" />Female</p>
        <p className="mt-1.5 flex items-baseline gap-1.5"><span className="text-[1.45rem] font-black leading-none tabular-nums text-slate-950">{female.toLocaleString()}</span><span className="text-[10px] font-bold text-rose-500">{femalePct}%</span></p>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-rose-100" aria-hidden="true"><div className="h-full rounded-full bg-gradient-to-r from-rose-400 to-rose-500" style={{ width: `${femalePct}%` }} /></div>
      </div>
    </div>
  );
}

type DailyVerifiedRow = { date: string; name: string; total: number; male: number; female: number };

function DailyVerifiedTooltip({ active, payload }: { active?: boolean; payload?: { payload?: DailyVerifiedRow }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white/95 px-4 py-3 shadow-[0_24px_50px_-24px_rgba(15,23,42,.4)] backdrop-blur">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{formatLongDate(row.date)}</p>
      <p className="mt-1 text-xl font-black tabular-nums text-slate-950">{row.total.toLocaleString()} <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">verified</span></p>
      <div className="mt-2 flex items-center gap-3 text-[10px] font-bold tabular-nums">
        <span className="inline-flex items-center gap-1 text-sky-700"><span className="h-2 w-2 rounded-full bg-sky-500" aria-hidden="true" />Male {row.male}</span>
        <span className="inline-flex items-center gap-1 text-rose-600"><span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />Female {row.female}</span>
      </div>
    </div>
  );
}

type DailyNonMemberRow = { date: string; name: string; total: number };

function DailyNonMemberTooltip({ active, payload }: { active?: boolean; payload?: { payload?: DailyNonMemberRow }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white/95 px-4 py-3 shadow-[0_24px_50px_-24px_rgba(15,23,42,.4)] backdrop-blur">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{formatLongDate(row.date)}</p>
      <p className="mt-1 text-xl font-black tabular-nums text-slate-950">{row.total.toLocaleString()} <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">non-members</span></p>
    </div>
  );
}

type DailyHeadcountChartRow = {
  date: string; name: string; total: number; adult: number; youth: number; children: number; campus: number;
  byCategory: Record<HeadcountCategory, { total: number; male: number; female: number; messageNumber: string; session: string }>;
};

function DailyHeadcountTooltip({ active, payload }: { active?: boolean; payload?: { payload?: DailyHeadcountChartRow }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const entries: [string, { total: number; male: number; female: number }][] = [
    ["Adult", row.byCategory.ADULT], ["Youth", row.byCategory.YOUTH], ["Children", row.byCategory.CHILDREN], ["Campus", row.byCategory.CAMPUS],
  ];
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white/95 px-4 py-3 shadow-[0_24px_50px_-24px_rgba(15,23,42,.4)] backdrop-blur">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{row.name} · {formatShortDate(row.date)}</p>
      <p className="mt-1 text-xl font-black tabular-nums text-slate-950">{row.total.toLocaleString()} <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">highest headcount</span></p>
      <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10px] font-semibold text-slate-500">
        {entries.map(([label, peak]) => (
          <div key={label} className="flex items-center justify-between gap-2">
            <span>{label}</span>
            <span className="font-bold tabular-nums text-slate-900">{peak.total.toLocaleString()} <span className="font-medium text-slate-400">({peak.male}M/{peak.female}F)</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}

type MinMaxHeadcountRow = { name: string; min: number; max: number; minDate: string; maxDate: string; hasData: boolean };

function MinMaxHeadcountTooltip({ active, payload, label }: { active?: boolean; payload?: { payload?: MinMaxHeadcountRow }[]; label?: string | number }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white/95 px-4 py-3 shadow-[0_24px_50px_-24px_rgba(15,23,42,.4)] backdrop-blur">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <div className="mt-1.5 space-y-1 text-[11px] font-semibold text-slate-500">
        <p className="flex items-center justify-between gap-4"><span>Min daily headcount</span><span className="font-bold tabular-nums text-slate-900">{row.min.toLocaleString()} <span className="font-medium text-slate-400">({formatShortDate(row.minDate)})</span></span></p>
        <p className="flex items-center justify-between gap-4"><span>Max daily headcount</span><span className="font-bold tabular-nums text-slate-900">{row.max.toLocaleString()} <span className="font-medium text-slate-400">({formatShortDate(row.maxDate)})</span></span></p>
      </div>
    </div>
  );
}

function DonutCenterLabel({ viewBox, total, caption }: { viewBox?: { cx?: number; cy?: number }; total: number; caption: string }) {
  const cx = viewBox?.cx ?? 0;
  const cy = viewBox?.cy ?? 0;
  return (
    <g>
      <text x={cx} y={cy - 6} textAnchor="middle" dominantBaseline="middle" fill="#64748b" fontSize={9} fontWeight={700} letterSpacing="0.12em">{caption}</text>
      <text x={cx} y={cy + 9} textAnchor="middle" dominantBaseline="middle" fill="#0f172a" fontSize={18} fontWeight={800}>{total.toLocaleString()}</text>
    </g>
  );
}

function EmptyPanel({ message }: { message: string }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-slate-50/60 px-4 py-8 text-center">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm" aria-hidden="true"><FileText className="h-4 w-4" /></span>
      <p className="max-w-sm text-xs font-medium leading-relaxed text-slate-500">{message}</p>
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading report">
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="h-64 animate-pulse rounded-[1.4rem] bg-slate-100 lg:col-span-2" />
        <div className="h-64 animate-pulse rounded-[1.4rem] bg-slate-100" />
        <div className="h-64 animate-pulse rounded-[1.4rem] bg-slate-100" />
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-36 animate-pulse rounded-[1.2rem] bg-slate-100" />)}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        {[0, 1].map((i) => <div key={i} className="h-96 animate-pulse rounded-[1.5rem] bg-slate-100" />)}
        <div className="h-80 animate-pulse rounded-[1.5rem] bg-slate-100 xl:col-span-2" />
      </div>
      <div className="h-72 animate-pulse rounded-[1.5rem] bg-slate-100" />
      <div className="grid gap-4 xl:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-96 animate-pulse rounded-[1.5rem] bg-slate-100" />)}
      </div>
    </div>
  );
}

export function ReportClient() {
  const [date, setDate] = useState<string>(() => localDateKey(new Date()));
  const [preparingPrint, setPreparingPrint] = useState(false);
  const printTimer = useRef<number | null>(null);
  useEffect(() => {
    const reset = () => setPreparingPrint(false);
    window.addEventListener("afterprint", reset);
    return () => {
      window.removeEventListener("afterprint", reset);
      if (printTimer.current) window.clearTimeout(printTimer.current);
    };
  }, []);
  function exportPdf() {
    if (preparingPrint) return;
    setPreparingPrint(true);
    if (printTimer.current) window.clearTimeout(printTimer.current);
    printTimer.current = window.setTimeout(() => {
      window.print();
      printTimer.current = window.setTimeout(() => setPreparingPrint(false), 500);
    }, 550);
  }
  const query = useQuery({
    queryKey: ["reports", date],
    queryFn: async () => {
      const response = await fetch(`/api/reports?date=${encodeURIComponent(date)}`);
      if (!response.ok) throw new Error("Could not load report");
      return response.json() as Promise<ReportData>;
    },
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    placeholderData: (previous) => previous,
  });
  const report = query.data;
  const effectiveDate = date || report?.date || localDateKey(new Date());
  const verified = report?.verified ?? { total: 0, male: 0, female: 0, byCategory: { ADULT: { total: 0, male: 0, female: 0 }, YOUTH: { total: 0, male: 0, female: 0 }, CHILDREN: { total: 0, male: 0, female: 0 }, CAMPUS: { total: 0, male: 0, female: 0 } } };
  const dayVerified = report?.dayVerified ?? { date: effectiveDate, total: 0, male: 0, female: 0 };
  const emptyHeat: HeatmapCell = { total: 0, male: 0, female: 0, other: 0 };
  const heatmap: VerificationHeatmap = report?.heatmap ?? { days: [], dayTotals: {}, totals: emptyHeat, groups: [], maxCell: 0 };
  const zeroGroupCell: GroupCategoryCell = { total: 0, male: 0, female: 0, other: 0 };
  const zeroCategoryMap: Record<HeadcountCategory, GroupCategoryCell> = { ADULT: zeroGroupCell, YOUTH: zeroGroupCell, CHILDREN: zeroGroupCell, CAMPUS: zeroGroupCell };
  const groupCategory: GroupCategoryBreakdown = report?.groupCategory ?? {
    groups: [],
    totals: zeroGroupCell,
    byCategory: zeroCategoryMap,
    uncategorized: 0,
    maxCell: 0,
  };
  const dailyCategoryVerification: DailyCategoryVerification = report?.dailyCategoryVerification ?? {
    days: [],
    byCategory: zeroCategoryMap,
    totals: zeroGroupCell,
    maxCell: 0,
  };
  const dailyHeadcountGender = report?.dailyHeadcountGender ?? [];
  const headcountGenderTotals = dailyHeadcountGender.reduce((totals, row) => {
    totals.male += row.male;
    totals.female += row.female;
    totals.total += row.total;
    for (const key of REPORT_CATEGORIES) totals.byCategory[key] += row.byCategory[key].total;
    return totals;
  }, { male: 0, female: 0, total: 0, byCategory: { ADULT: 0, YOUTH: 0, CHILDREN: 0, CAMPUS: 0 } as Record<HeadcountCategory, number> });
  const peakDailyVerificationDay = dailyCategoryVerification.days.reduce<typeof dailyCategoryVerification.days[number] | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const peakHeadcountGenderDay = dailyHeadcountGender.reduce<DailyHeadcountGenderRow | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const zeroHeadcountCategory = { male: 0, female: 0, total: 0 };
  const headcountDay: HeadcountDay = report?.headcountDay ?? { date: effectiveDate, total: 0, male: 0, female: 0, byCategory: { ADULT: zeroHeadcountCategory, YOUTH: zeroHeadcountCategory, CHILDREN: zeroHeadcountCategory, CAMPUS: zeroHeadcountCategory } };
  const ageGroups = report?.ageGroups ?? [];
  const altarCall: AltarCallBreakdown = report?.altarCall ?? { male: 0, female: 0, total: 0, byDay: [], byCategory: { ADULT: { male: 0, female: 0, total: 0 }, YOUTH: { male: 0, female: 0, total: 0 }, CHILDREN: { male: 0, female: 0, total: 0 }, CAMPUS: { male: 0, female: 0, total: 0 } } };
  const visitors: VisitorsBreakdown = report?.visitors ?? { male: 0, female: 0, total: 0, byDay: [], byCategory: { ADULT: { male: 0, female: 0, total: 0 }, YOUTH: { male: 0, female: 0, total: 0 }, CHILDREN: { male: 0, female: 0, total: 0 }, CAMPUS: { male: 0, female: 0, total: 0 } } };
  const convertVisitorDays = [...new Set([...altarCall.byDay.map((day) => day.date), ...visitors.byDay.map((day) => day.date)])]
    .sort()
    .map((date) => ({
      date,
      converts: altarCall.byDay.find((day) => day.date === date) ?? { date, male: 0, female: 0, total: 0 },
      visitors: visitors.byDay.find((day) => day.date === date) ?? { date, male: 0, female: 0, total: 0 },
    }));
  const zeroBaptismCategory = { male: 0, female: 0, total: 0 };
  const baptism: BaptismBreakdown = report?.baptism ?? { male: 0, female: 0, total: 0, byCategory: { ADULT: zeroBaptismCategory, YOUTH: zeroBaptismCategory, CHILDREN: zeroBaptismCategory, CAMPUS: zeroBaptismCategory } };
  const membership: MembershipBreakdown = report?.membership ?? { members: 0, nonMembers: 0, total: 0 };
  const membershipData = [
    { name: "Members", value: membership.members, fill: "var(--secondary)" },
    { name: "Non-Members", value: membership.nonMembers, fill: "var(--color-amber-500)" },
  ].filter((entry) => entry.value > 0);
  const registeredTotal = report?.registeredTotal ?? 0;
  const verifiedPct = share(verified.total, registeredTotal);
  const categoryLabel = (key: HeadcountCategory) => HEADCOUNT_CATEGORIES.find((entry) => entry.key === key)?.singular ?? key;

  const dailyHighest = report?.dailyHighestHeadcount ?? [];
  const dailyVerifiedData: DailyVerifiedRow[] = heatmap.days.map((day) => {
    const cell = heatmap.dayTotals[day] ?? emptyHeat;
    return { date: day, name: formatShortDate(day), total: cell.total, male: cell.male, female: cell.female };
  });
  const dailyVerifiedTotal = dailyVerifiedData.reduce((sum, row) => sum + row.total, 0);
  const dailyVerifiedPeak = dailyVerifiedData.reduce<DailyVerifiedRow | null>((best, row) => (!best || row.total > best.total ? row : best), null);
  const dailyHeadcountData: DailyHeadcountChartRow[] = dailyHighest.map((day) => ({
    date: day.date,
    name: day.dayLabel,
    total: day.total,
    adult: day.byCategory.ADULT.total,
    youth: day.byCategory.YOUTH.total,
    children: day.byCategory.CHILDREN.total,
    campus: day.byCategory.CAMPUS.total,
    byCategory: day.byCategory,
  }));
  const hasDailyHeadcount = dailyHeadcountData.some((day) => day.total > 0);
  const peakHeadcount = dailyHeadcountData.reduce<DailyHeadcountChartRow | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  const dailyNonMemberData: DailyNonMemberRow[] = (report?.dailyNonMembers ?? []).map((day) => ({ date: day.date, name: formatShortDate(day.date), total: day.total }));
  const dailyNonMemberTotal = dailyNonMemberData.reduce((sum, row) => sum + row.total, 0);
  const dailyNonMemberPeak = dailyNonMemberData.reduce<DailyNonMemberRow | null>((best, row) => (!best || row.total > best.total ? row : best), null);
  const headcountRanges: HeadcountRanges = report?.headcountRanges ?? { ADULT: null, YOUTH: null, CHILDREN: null, CAMPUS: null };
  const headcountData: MinMaxHeadcountRow[] = REPORT_CATEGORIES.map((key) => {
    const range: HeadcountRange = headcountRanges[key];
    return { name: categoryLabel(key), min: range?.min ?? 0, max: range?.max ?? 0, minDate: range?.minDate ?? "", maxDate: range?.maxDate ?? "", hasData: Boolean(range) };
  });
  const hasHeadcount = headcountData.some((row) => row.hasData);
  const maxAgeCount = Math.max(1, ...ageGroups.map((group) => group.count));

  return (
    <div className={`report-page mx-auto max-w-[1400px] space-y-5 px-1 py-2 ${preparingPrint ? "report-print-prep" : ""}`}>
      <div className="report-screen space-y-5">
      <section className="report-masthead report-avoid-break relative overflow-hidden rounded-[1.5rem] border border-[var(--border)] bg-gradient-to-br from-[#0b1f3a] via-[#123a70] to-[#1d4ed8] p-5 text-white shadow-[0_32px_80px_-42px_rgba(11,31,58,.85)] sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:linear-gradient(rgba(255,255,255,.45)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.45)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:linear-gradient(to_bottom_right,black,transparent_75%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-sky-400/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-300/15 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[1rem] bg-white p-1.5 shadow-[0_18px_36px_-18px_rgba(0,0,0,.65)] ring-1 ring-white/40 sm:h-16 sm:w-16 sm:rounded-[1.15rem] sm:p-2">
              <img src="/deeper-life-bible-church-logo.jpg" alt="Deeper Life Bible Church logo" width={64} height={64} className="h-full w-full object-contain" />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-sky-200"><span className="h-1.5 w-1.5 rounded-full bg-sky-300 shadow-[0_0_10px_rgba(125,211,252,.8)]" aria-hidden="true" />Executive report</p>
              <h1 className="mt-2 text-[1.75rem] font-semibold leading-[1.05] tracking-[-0.04em] [overflow-wrap:anywhere] sm:text-[2.5rem]">December 2026 Retreat</h1>
              <p className="mt-2.5 max-w-2xl text-[13px] leading-relaxed text-sky-100/80">Executive overview of verification performance, daily attendance and peak headcount across every category.</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-sky-100/70">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />Report day: <strong className="font-semibold text-white">{formatLongDate(effectiveDate)}</strong></span>
                <span className="hidden h-1 w-1 rounded-full bg-sky-200/50 sm:block" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />Generated {formatGenerated(report?.generatedAt)}</span>
                <span className="hidden h-1 w-1 rounded-full bg-sky-200/50 sm:block" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5"><span className={`h-1.5 w-1.5 rounded-full bg-emerald-300 ${query.isFetching ? "animate-pulse" : ""}`} aria-hidden="true" />{query.isFetching ? "Updating" : "Live records"}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end print:hidden">
            <label className="block">
              <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.14em] text-sky-200/80">Report day</span>
              <input type="date" value={effectiveDate} onChange={(event) => { if (event.target.value) setDate(event.target.value); }} className="h-11 w-full rounded-xl border border-white/20 bg-white/10 px-3 text-sm font-semibold text-white outline-none backdrop-blur transition focus:border-white/60 focus:ring-4 focus:ring-white/10 [color-scheme:dark] sm:w-auto" />
            </label>
            <button type="button" onClick={exportPdf} disabled={preparingPrint} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#0b1f3a] shadow-[0_18px_38px_-18px_rgba(0,0,0,.7)] transition hover:bg-sky-50 active:translate-y-px disabled:opacity-70"><Download className="h-4 w-4" aria-hidden="true" />Export PDF</button>
          </div>
        </div>
      </section>

      {query.isError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">Report could not be loaded. Check your connection and try again.</div>}

      {query.isLoading && !report ? <ReportSkeleton /> : (
        <>
          <section aria-labelledby="report-verification-heading" className="space-y-3">
            <SectionHeading id="report-verification-heading" icon={BadgeCheck} title="Verification performance" hint="Confirmed attendees overall, by category and for the selected day" />
            <div className="report-top-grid grid gap-4 lg:grid-cols-4">
              <article className="report-overall-card report-avoid-break premium-card relative overflow-hidden p-5 sm:p-6 lg:col-span-2">
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" />
                <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-sky-400/10 blur-3xl" />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Total verified</p>
                    <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="report-metric-value text-[3rem] font-black leading-none tracking-[-0.05em] tabular-nums text-slate-950 sm:text-[3.6rem]">{verified.total.toLocaleString()}</span>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">{verifiedPct}% of registered</span>
                    </p>
                    <p className="mt-2 text-xs text-slate-500">{registeredTotal.toLocaleString()} total registrations on record</p>
                  </div>
                  <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_16px_30px_-14px_rgba(37,99,235,.7)]"><BadgeCheck className="h-5 w-5" /></span>
                </div>
                <div className="relative mt-5"><MaleFemaleTiles male={verified.male} female={verified.female} total={verified.total} /></div>
              </article>

              <article className="report-avoid-break premium-card relative overflow-hidden p-5 sm:p-6">
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-400 via-teal-500 to-sky-400" />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Verified on selected day</p>
                    <p className="report-metric-value mt-2.5 text-[2.6rem] font-black leading-none tracking-[-0.05em] tabular-nums text-slate-950">{dayVerified.total.toLocaleString()}</p>
                    <p className="mt-1.5 text-[11px] font-semibold text-slate-500">{formatLongDate(effectiveDate)}</p>
                  </div>
                  <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.95rem] bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_16px_30px_-14px_rgba(13,148,136,.7)]"><CalendarDays className="h-5 w-5" /></span>
                </div>
                <div className="mt-5"><MaleFemaleTiles male={dayVerified.male} female={dayVerified.female} total={dayVerified.total} /></div>
              </article>

              <article className="report-avoid-break premium-card relative overflow-hidden p-5 sm:p-6">
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-500" />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Highest daily headcount</p>
                    <p className="report-metric-value mt-2.5 text-[2.6rem] font-black leading-none tracking-[-0.05em] tabular-nums text-slate-950">{headcountDay.total.toLocaleString()}</p>
                    <p className="mt-1.5 text-[11px] font-semibold text-slate-500">{formatLongDate(effectiveDate)}</p>
                  </div>
                  <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.95rem] bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-[0_16px_30px_-14px_rgba(2,132,199,.7)]"><Users className="h-5 w-5" /></span>
                </div>
                <div className="mt-5"><MaleFemaleTiles male={headcountDay.male} female={headcountDay.female} total={headcountDay.total} /></div>
              </article>
            </div>

            <div className="report-category-grid grid grid-cols-2 gap-3 xl:grid-cols-4">
              {REPORT_CATEGORIES.map((key) => {
                const totals = verified.byCategory[key];
                const meta = CATEGORY_STYLE[key];
                return (
                  <article key={key} className="report-avoid-break premium-card relative overflow-hidden p-4 sm:p-5">
                    <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${meta.bar}`} />
                    <span aria-hidden="true" className={`pointer-events-none absolute -right-12 -top-12 h-28 w-28 rounded-full bg-gradient-to-br ${meta.glow} to-transparent blur-2xl`} />
                    <div className="relative">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500 sm:text-[10px]">{categoryLabel(key)} verified</p>
                        <span className={`hidden h-6 w-6 items-center justify-center rounded-lg border sm:flex ${meta.chip}`} aria-hidden="true"><Users className="h-3 w-3" /></span>
                      </div>
                      <p className="report-metric-value report-metric-value-sm mt-2 text-[1.9rem] font-black leading-none tracking-[-0.04em] tabular-nums text-slate-950">{totals.total.toLocaleString()}</p>
                      <div className="mt-3.5 grid grid-cols-2 gap-2 text-[10px] font-semibold sm:text-[11px]">
                        <span className="rounded-lg border border-blue-100 bg-blue-50/70 px-2 py-1.5 text-blue-700">Male <strong className="float-right tabular-nums">{totals.male.toLocaleString()}</strong></span>
                        <span className="rounded-lg border border-rose-100 bg-rose-50/70 px-2 py-1.5 text-rose-700">Female <strong className="float-right tabular-nums">{totals.female.toLocaleString()}</strong></span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="report-daily-heading" className="space-y-3">
            <SectionHeading id="report-daily-heading" icon={BarChart3} title="Daily performance" hint="Daily verification totals, non-members, highest headcount and category min/max ranges" />
            <div className="report-daily-grid grid gap-4 xl:grid-cols-3">
              <ReportCard id="report-daily-verified-heading" icon={CalendarCheck} title="Verified attendees by day" subtitle="Total verified attendance recorded each day." badge={dailyVerifiedTotal > 0 ? <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">Peak {dailyVerifiedPeak?.total.toLocaleString() ?? 0} · {dailyVerifiedPeak ? formatShortDate(dailyVerifiedPeak.date) : "—"}</span> : undefined}>
                {dailyVerifiedTotal === 0 ? (
                  <EmptyPanel message="No verifications recorded yet. Daily verified totals will appear here as attendees are verified." />
                ) : (
                  <>
                    <div className="report-chart h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dailyVerifiedData} margin={{ top: 28, right: 10, left: -4, bottom: 4 }}>
                          <defs>
                            <linearGradient id="reportVerifiedBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--ring)" stopOpacity={0.95} /><stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.55} /></linearGradient>
                            <linearGradient id="reportVerifiedPeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" /><stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.9} /></linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b", fontFamily: "inherit", fontWeight: 600 }} tickLine={false} axisLine={false} tickMargin={10} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b", fontFamily: "inherit" }} tickLine={false} axisLine={false} width={40} />
                          <Tooltip content={<DailyVerifiedTooltip />} cursor={{ fill: "rgba(37,99,235,0.06)", radius: 12 }} />
                          <Bar dataKey="total" radius={[10, 10, 4, 4]} maxBarSize={64} isAnimationActive={false}>
                            {dailyVerifiedData.map((entry) => <Cell key={entry.date} fill={dailyVerifiedPeak && entry.date === dailyVerifiedPeak.date ? "url(#reportVerifiedPeak)" : "url(#reportVerifiedBar)"} />)}
                            <LabelList dataKey="total" position="top" offset={8} fill="var(--primary)" fontSize={12} fontWeight={800} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-slate-50/70 px-3.5 py-2.5 text-[10px] font-semibold text-slate-500">
                      <span>Daily average <strong className="text-slate-900">{Math.round(dailyVerifiedTotal / Math.max(1, dailyVerifiedData.length)).toLocaleString()}</strong></span>
                      <span className="inline-flex items-center gap-2"><span className="inline-flex items-center gap-1 text-sky-700"><span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />Male {heatmap.totals.male}</span><span className="text-slate-300" aria-hidden="true">·</span><span className="inline-flex items-center gap-1 text-rose-600"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />Female {heatmap.totals.female}</span></span>
                    </div>
                  </>
                )}
              </ReportCard>

              <ReportCard id="report-headcount-heading" icon={BarChart3} title="Highest daily headcount" subtitle="Each day's highest message count is picked per category, then categories are summed into one daily total." badge={peakHeadcount && hasDailyHeadcount ? <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[10px] font-bold text-sky-700">Peak {peakHeadcount.total.toLocaleString()} · {peakHeadcount.name}</span> : undefined}>
                {!hasDailyHeadcount ? (
                  <EmptyPanel message="No headcount entries yet. Daily highest headcount totals will appear here once attendance is recorded." />
                ) : (
                  <>
                    <div className="report-chart h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dailyHeadcountData} margin={{ top: 28, right: 10, left: -4, bottom: 4 }}>
                          <defs>
                            <linearGradient id="reportHeadcountBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.95} /><stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.55} /></linearGradient>
                            <linearGradient id="reportHeadcountPeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" /><stop offset="100%" stopColor="var(--secondary)" /></linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b", fontFamily: "inherit", fontWeight: 600 }} tickLine={false} axisLine={false} tickMargin={10} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b", fontFamily: "inherit" }} tickLine={false} axisLine={false} width={40} />
                          <Tooltip content={<DailyHeadcountTooltip />} cursor={{ fill: "rgba(37,99,235,0.06)", radius: 12 }} />
                          <Bar dataKey="total" radius={[10, 10, 4, 4]} maxBarSize={64} isAnimationActive={false}>
                            {dailyHeadcountData.map((entry) => <Cell key={entry.date} fill={peakHeadcount && entry.date === peakHeadcount.date ? "url(#reportHeadcountPeak)" : "url(#reportHeadcountBar)"} />)}
                            <LabelList dataKey="total" position="top" offset={8} fill="var(--primary)" fontSize={12} fontWeight={800} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-slate-50/70 px-3.5 py-2.5 text-[10px] font-semibold text-slate-500">
                      <span>Peak day <strong className="text-slate-900">{peakHeadcount?.name ?? "—"}</strong> ({peakHeadcount ? formatShortDate(peakHeadcount.date) : "—"})</span>
                      <span>Recorded days <strong className="text-slate-900">{dailyHeadcountData.length}</strong></span>
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Each day: highest message headcount per category (Adult, Youth, Children, Campus) — repeated message numbers counted once — summed into the daily total.</p>
                  </>
                )}
              </ReportCard>

              <ReportCard
                id="report-nonmembers-daily-heading"
                icon={Users}
                title="Daily number of non-members"
                subtitle="Verified attendees with an explicit Non-member role, grouped by verification day."
                badge={dailyNonMemberTotal > 0 ? <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[10px] font-bold text-indigo-700">Total {dailyNonMemberTotal.toLocaleString()}</span> : undefined}
              >
                {dailyNonMemberTotal === 0 ? (
                  <EmptyPanel message="No verified non-members recorded yet. Daily non-member counts will appear here as they are verified." />
                ) : (
                  <>
                    <div className="report-chart h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dailyNonMemberData} margin={{ top: 28, right: 10, left: -4, bottom: 4 }}>
                          <defs>
                            <linearGradient id="reportNonMemberBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#818cf8" stopOpacity={0.95} /><stop offset="100%" stopColor="#4f46e5" stopOpacity={0.55} /></linearGradient>
                            <linearGradient id="reportNonMemberPeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4f46e5" /><stop offset="100%" stopColor="#312e81" /></linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b", fontFamily: "inherit", fontWeight: 600 }} tickLine={false} axisLine={false} tickMargin={10} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b", fontFamily: "inherit" }} tickLine={false} axisLine={false} width={34} />
                          <Tooltip content={<DailyNonMemberTooltip />} cursor={{ fill: "rgba(79,70,229,0.06)", radius: 12 }} />
                          <Bar dataKey="total" radius={[10, 10, 4, 4]} maxBarSize={54} isAnimationActive={false}>
                            {dailyNonMemberData.map((entry) => <Cell key={entry.date} fill={dailyNonMemberPeak && entry.date === dailyNonMemberPeak.date ? "url(#reportNonMemberPeak)" : "url(#reportNonMemberBar)"} />)}
                            <LabelList dataKey="total" position="top" offset={8} fill="#4338ca" fontSize={12} fontWeight={800} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-slate-50/70 px-3.5 py-2.5 text-[10px] font-semibold text-slate-500">
                      <span>Peak day <strong className="text-slate-900">{dailyNonMemberPeak ? formatShortDate(dailyNonMemberPeak.date) : "—"}</strong> ({dailyNonMemberPeak?.total.toLocaleString() ?? 0})</span>
                      <span>Recorded days <strong className="text-slate-900">{dailyNonMemberData.length}</strong></span>
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Counts use the defined membership rule: every role except an explicit Non-member counts as a Member.</p>
                  </>
                )}
              </ReportCard>

              <ReportCard
                id="report-minmax-heading"
                icon={TrendingUp}
                title="Min & max daily headcount by category"
                subtitle="Each category's highest message per day, compared across recorded days."
                className="report-minmax-card xl:col-span-3"
                badge={<div className="flex items-center gap-2 text-[10px] font-bold"><span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-sky-700"><TrendingDown className="h-3 w-3" aria-hidden="true" />Min</span><span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-blue-700"><TrendingUp className="h-3 w-3" aria-hidden="true" />Max</span></div>}
              >
                {!hasHeadcount ? (
                  <EmptyPanel message="No headcount entries yet. Min and max daily headcount will appear here once attendance is recorded." />
                ) : (
                  <>
                    <div className="report-chart report-chart-wide h-72 w-full sm:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={headcountData} margin={{ top: 24, right: 12, left: -4, bottom: 4 }} barGap={6}>
                          <defs>
                            <linearGradient id="reportMinHeadcountBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.85} /><stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.35} /></linearGradient>
                            <linearGradient id="reportMaxHeadcountBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" /><stop offset="100%" stopColor="var(--secondary)" /></linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b", fontFamily: "inherit", fontWeight: 600 }} tickLine={false} axisLine={false} tickMargin={10} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b", fontFamily: "inherit" }} tickLine={false} axisLine={false} width={40} />
                          <Tooltip content={<MinMaxHeadcountTooltip />} cursor={{ fill: "rgba(37,99,235,0.06)", radius: 12 }} />
                          <Bar dataKey="min" name="Min daily headcount" fill="url(#reportMinHeadcountBar)" radius={[8, 8, 0, 0]} maxBarSize={46} isAnimationActive={false}>
                            <LabelList dataKey="min" position="top" offset={8} fill="#64748b" fontSize={11} fontWeight={700} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                          </Bar>
                          <Bar dataKey="max" name="Max daily headcount" fill="url(#reportMaxHeadcountBar)" radius={[8, 8, 0, 0]} maxBarSize={46} isAnimationActive={false}>
                            <LabelList dataKey="max" position="top" offset={8} fill="var(--primary)" fontSize={11} fontWeight={800} formatter={(value: unknown) => Number(value) > 0 ? Number(value).toLocaleString() : ""} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Repeated message numbers for the same category and day are counted once — the entry with the highest recorded total is selected, never summed twice.</p>
                  </>
                )}
              </ReportCard>
            </div>
          </section>

          <section className="report-heatmap-card report-avoid-break premium-card p-5 sm:p-6" aria-labelledby="report-heatmap-heading">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="report-heatmap-heading" className="flex items-center gap-2 text-[12px] font-semibold tracking-[-0.01em] text-slate-900"><span className="h-3 w-[2px] rounded-full bg-gradient-to-b from-sky-500 to-blue-600" aria-hidden="true" />Group breakdown vs daily verification</h2>
                <p className="mt-1 text-[11px] text-slate-500">Verified attendees by group and day, with male and female breakdown inside every cell.</p>
              </div>
              {heatmap.days.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/70 px-2.5 py-1 text-blue-700">
                    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-500" aria-hidden="true" />Male {heatmap.totals.male}</span>
                    <span className="text-blue-200" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-rose-600"><span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />Female {heatmap.totals.female}</span>
                  </span>
                  <div className="flex items-center gap-2" aria-label="Heatmap intensity legend">
                    <span>Fewer</span>
                    <span className="flex items-center gap-1" aria-hidden="true">
                      {[0.15, 0.35, 0.55, 0.75, 1].map((ratio) => <span key={ratio} className="h-3.5 w-5 rounded-[4px] border border-white shadow-sm" style={heatCellStyle(Math.max(1, Math.round(ratio * 8)), 8)} />)}
                    </span>
                    <span>More</span>
                    <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 tabular-nums text-slate-600">peak {heatmap.maxCell}</span>
                  </div>
                </div>
              )}
            </div>
            {heatmap.days.length === 0 ? (
              <EmptyPanel message="No verifications recorded yet. Daily group verification activity will appear here as attendees are verified." />
            ) : (
              <>
                {/* Mobile: every day fits on screen — no sideways scrolling */}
                <div className="space-y-2.5 sm:hidden print:hidden" aria-label="Group by daily verification heatmap">
                  <div className="grid gap-1.5" style={{ gridTemplateColumns: `minmax(0,1.35fr) repeat(${heatmap.days.length}, minmax(0,1fr))` }}>
                    <span className="self-end text-[8px] font-bold uppercase tracking-[0.12em] text-slate-400">Group</span>
                    {heatmap.days.map((day) => {
                      const [dayNumber, month] = formatShortDate(day).split(" ");
                      return <span key={day} className="text-center text-[8px] font-bold uppercase leading-tight tracking-[0.02em] text-slate-400"><span className="block">{dayNumber}</span><span className="block">{month}</span></span>;
                    })}
                  </div>
                  {heatmap.groups.map((group) => (
                    <div key={group.name} className="rounded-2xl border border-[var(--border)] bg-gradient-to-b from-white to-slate-50/70 p-2.5 shadow-sm">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-semibold text-slate-800">{group.name}</span>
                        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-bold tabular-nums text-slate-600 ring-1 ring-[var(--border)]">{group.total.toLocaleString()} total</span>
                      </div>
                      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${heatmap.days.length}, minmax(0,1fr))` }}>
                        {heatmap.days.map((day) => <HeatmapTile key={day} cell={group.cells[day] ?? emptyHeat} max={heatmap.maxCell} name={group.name} day={day} compact />)}
                      </div>
                    </div>
                  ))}
                  <div className="rounded-2xl bg-gradient-to-r from-[#0b1f3a] to-[#143a67] p-2.5 text-white shadow-sm">
                    <div className="mb-2 flex items-center justify-between gap-2"><span className="text-[9px] font-bold uppercase tracking-[0.14em] text-sky-200">All groups</span><span className="shrink-0 text-[10px] font-bold tabular-nums">{heatmap.totals.total.toLocaleString()} total</span></div>
                    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${heatmap.days.length}, minmax(0,1fr))` }}>
                      {heatmap.days.map((day) => {
                        const cell = heatmap.dayTotals[day] ?? emptyHeat;
                        return (
                          <div key={day} className="flex min-h-[44px] flex-col items-center justify-center rounded-xl bg-white/10 px-1 py-1.5 text-center">
                            <span className="text-[12px] font-black leading-none tabular-nums">{cell.total}</span>
                            <span className="mt-1 text-[7.5px] font-bold tabular-nums text-sky-100/90">M{cell.male} / F{cell.female}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Tablet / desktop / print: full matrix */}
                <div className="hidden overflow-x-auto pb-1 sm:block print:block print:overflow-visible">
                  <table className="report-heatmap-table w-full min-w-[720px] border-separate border-spacing-1.5 text-[11px]" aria-label="Group by daily verification heatmap with gender breakdown">
                    <thead>
                      <tr>
                        <th scope="col" className="rounded-xl bg-gradient-to-b from-slate-50 to-slate-100/70 px-3 py-2.5 text-left text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Group</th>
                        {heatmap.days.map((day) => {
                          const cell = heatmap.dayTotals[day] ?? emptyHeat;
                          return (
                            <th key={day} scope="col" className="rounded-xl bg-gradient-to-b from-slate-50 to-slate-100/70 px-2 py-2.5 text-center">
                              <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600">{formatShortDate(day)}</span>
                              <span className="mt-1 flex items-center justify-center gap-1.5 text-[9px] font-semibold tabular-nums text-slate-400">
                                <span className="inline-flex items-center gap-1 text-sky-600"><span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />{cell.male}</span>
                                <span className="text-slate-300" aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 text-rose-500"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />{cell.female}</span>
                              </span>
                            </th>
                          );
                        })}
                        <th scope="col" className="rounded-xl bg-gradient-to-b from-slate-50 to-slate-100/70 px-3 py-2.5 text-right text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {heatmap.groups.map((group) => (
                        <tr key={group.name} className="group/row">
                          <th scope="row" className="min-w-[145px] max-w-[210px] rounded-xl border border-[var(--border)] bg-gradient-to-r from-white to-slate-50 px-3 py-2.5 text-left align-middle">
                            <span className="block text-[12px] font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">{group.name}</span>
                            <span className="mt-1 flex items-center gap-2.5 text-[9px] font-bold tabular-nums text-slate-500">
                              <span className="inline-flex items-center gap-1 text-sky-700"><span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />M {group.male}</span>
                              <span className="inline-flex items-center gap-1 text-rose-600"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />F {group.female}</span>
                            </span>
                          </th>
                          {heatmap.days.map((day) => <td key={day} className="p-0.5 align-middle"><HeatmapTile cell={group.cells[day] ?? emptyHeat} max={heatmap.maxCell} name={group.name} day={day} /></td>)}
                          <td className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 text-right align-middle">
                            <span className="block text-[16px] font-black leading-none tabular-nums text-slate-950">{group.total.toLocaleString()}</span>
                            <span className="mt-1 block text-[9px] font-semibold tabular-nums text-slate-400">verified</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="rounded-xl bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-3 py-2.5 text-left">
                          <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-sky-200">All groups</span>
                          <span className="mt-1 flex items-center gap-2.5 text-[9px] font-bold tabular-nums text-white/85"><span className="text-sky-200">M {heatmap.totals.male}</span><span className="text-rose-200">F {heatmap.totals.female}</span></span>
                        </td>
                        {heatmap.days.map((day) => {
                          const cell = heatmap.dayTotals[day] ?? emptyHeat;
                          return (
                            <td key={day} className="p-0.5">
                              <div className="flex min-h-[56px] flex-col items-center justify-center rounded-[1rem] bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-2 text-center text-white shadow-sm">
                                <span className="text-[16px] font-black leading-none tabular-nums">{cell.total}</span>
                                <span className="mt-1 flex items-center justify-center gap-1.5 text-[8px] font-bold tabular-nums text-white/80">
                                  <span className="inline-flex items-center gap-0.5"><span className="h-1 w-1 rounded-full bg-sky-300" aria-hidden="true" />{cell.male}</span>
                                  <span className="text-white/30" aria-hidden="true">/</span>
                                  <span className="inline-flex items-center gap-0.5"><span className="h-1 w-1 rounded-full bg-rose-300" aria-hidden="true" />{cell.female}</span>
                                </span>
                              </div>
                            </td>
                          );
                        })}
                        <td className="rounded-xl bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-3 py-2.5 text-right text-white">
                          <span className="block text-[16px] font-black tabular-nums">{heatmap.totals.total.toLocaleString()}</span>
                          <span className="mt-1 block text-[9px] font-semibold text-sky-200">total verified</span>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </>
            )}
          </section>

          <section className="report-avoid-break premium-card p-5 sm:p-6" aria-labelledby="report-group-category-heading">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="report-group-category-heading" className="flex items-center gap-2 text-[12px] font-semibold tracking-[-0.01em] text-slate-900"><span className="h-3 w-[2px] rounded-full bg-gradient-to-b from-sky-500 to-blue-600" aria-hidden="true" />Group verification by category</h2>
                <p className="mt-1 text-[11px] text-slate-500">Verified attendees for every group, broken down by Adult, Youth, Children and Campus with male and female splits.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/70 px-2.5 py-1 text-blue-700"><span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />Male {groupCategory.totals.male.toLocaleString()}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-100 bg-rose-50/70 px-2.5 py-1 text-rose-600"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />Female {groupCategory.totals.female.toLocaleString()}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 tabular-nums text-slate-600">{groupCategory.totals.total.toLocaleString()} verified</span>
              </div>
            </div>

            {groupCategory.groups.length === 0 ? (
              <EmptyPanel message="No verified attendees yet. The group and category matrix will appear once verifications are recorded." />
            ) : (
              <>
                <div className="hidden sm:block">
                  <table className="w-full table-fixed border-separate border-spacing-1.5 text-[11px]" aria-label="Verified group breakdown by category and gender">
                    <colgroup>
                      <col className="w-[22%]" />
                      {REPORT_CATEGORIES.map((key) => <col key={key} />)}
                      <col className="w-[15%]" />
                    </colgroup>
                    <thead>
                      <tr className="bg-[#0b1f3a] text-white">
                        <th scope="col" className="rounded-xl px-3 py-2.5 text-left text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Group</th>
                        {REPORT_CATEGORIES.map((key) => <th key={key} scope="col" className="rounded-xl px-2 py-2.5 text-center text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">{categoryLabel(key)}</th>)}
                        <th scope="col" className="rounded-xl px-2 py-2.5 text-right text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupCategory.groups.map((group) => (
                        <tr key={group.name}>
                          <th scope="row" className="rounded-xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-3 py-2 text-left align-middle">
                            <span className="block truncate text-[12px] font-bold text-slate-900" title={group.name}>{group.name}</span>
                            <span className="mt-0.5 flex items-center gap-2 text-[9px] font-bold tabular-nums text-slate-500"><span className="text-sky-700">M {group.male}</span><span className="text-rose-600">F {group.female}</span></span>
                          </th>
                          {REPORT_CATEGORIES.map((key) => <td key={key} className="p-0 align-middle"><GroupCategoryTile cell={group.byCategory[key]} max={groupCategory.maxCell} /></td>)}
                          <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2.5 py-2 text-right align-middle text-white">
                            <span className="block text-[15px] font-black leading-none tabular-nums">{group.total.toLocaleString()}</span>
                            <span className="mt-1 block text-[8px] font-bold tabular-nums text-sky-200">M{group.male} / F{group.female}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="rounded-xl bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-3 py-2 text-left text-white"><span className="block text-[9px] font-black uppercase tracking-[0.14em] text-sky-200">All groups</span><span className="mt-0.5 flex gap-2 text-[8.5px] font-bold tabular-nums text-white/85"><span className="text-sky-200">M {groupCategory.totals.male}</span><span className="text-rose-200">F {groupCategory.totals.female}</span></span></td>
                        {REPORT_CATEGORIES.map((key) => {
                          const cell = groupCategory.byCategory[key];
                          return <td key={key} className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-2 text-center text-white"><span className="block text-[14px] font-black leading-none tabular-nums">{cell.total.toLocaleString()}</span><span className="mt-1 block text-[8px] font-bold tabular-nums text-sky-200">M{cell.male} / F{cell.female}</span></td>;
                        })}
                        <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2.5 py-2 text-right text-white"><span className="block text-[16px] font-black leading-none tabular-nums">{groupCategory.totals.total.toLocaleString()}</span><span className="mt-1 block text-[8px] font-semibold text-sky-200">verified</span></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="space-y-2.5 sm:hidden" aria-label="Verified group breakdown by category and gender">
                  {groupCategory.groups.map((group) => (
                    <div key={group.name} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-bold text-slate-900">{group.name}</span>
                        <span className="shrink-0 rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-black tabular-nums text-white">{group.total.toLocaleString()} verified</span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        {REPORT_CATEGORIES.map((key) => (
                          <div key={key} className="rounded-xl border border-slate-100 bg-slate-50/70 p-1.5">
                            <p className="mb-1 text-[8px] font-bold uppercase tracking-[0.1em] text-slate-500">{categoryLabel(key)}</p>
                            <GroupCategoryTile cell={group.byCategory[key]} max={groupCategory.maxCell} compact />
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[9px] font-bold tabular-nums text-slate-600">
                        <span>Male <strong className="text-sky-700">{group.male}</strong></span>
                        <span>Female <strong className="text-rose-600">{group.female}</strong></span>
                        <span>Total <strong className="text-slate-950">{group.total}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {groupCategory.uncategorized > 0 && <p className="mt-3 text-[10px] leading-relaxed text-slate-400">Group and overall totals include {groupCategory.uncategorized.toLocaleString()} verified record{groupCategory.uncategorized === 1 ? "" : "s"} with a category outside Adult, Youth, Children and Campus.</p>}
          </section>

          <section aria-labelledby="report-matrices-heading" className="space-y-4">
            <SectionHeading id="report-matrices-heading" icon={LayoutGrid} title="Daily matrices" hint="Daily verification by category and daily headcount by gender, with premium split visuals" />

            <ReportCard
              id="report-daily-category-matrix-heading"
              icon={CalendarCheck}
              title="Daily verification by category"
              subtitle="Verified attendees by day across Adult, Youth, Children and Campus, with male and female splits."
              badge={peakDailyVerificationDay && peakDailyVerificationDay.total > 0 ? <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700">Peak {peakDailyVerificationDay.total.toLocaleString()} · {formatShortDate(peakDailyVerificationDay.date)}</span> : undefined}
            >
              {dailyCategoryVerification.days.length === 0 ? (
                <EmptyPanel message="No verified attendees yet. The daily category matrix will appear once verifications are recorded." />
              ) : (
                <>
                  <div className="hidden sm:block">
                    <table className="w-full table-fixed border-separate border-spacing-1.5 text-[11px]" aria-label="Daily verification by category and gender">
                      <colgroup><col className="w-[16%]" />{REPORT_CATEGORIES.map((key) => <col key={key} />)}<col className="w-[15%]" /></colgroup>
                      <thead>
                        <tr className="bg-[#0b1f3a] text-white">
                          <th scope="col" className="rounded-xl px-3 py-2 text-left text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Day</th>
                          {REPORT_CATEGORIES.map((key) => <th key={key} scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">{categoryLabel(key)}</th>)}
                          <th scope="col" className="rounded-xl px-2 py-2 text-right text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailyCategoryVerification.days.map((day) => (
                          <tr key={day.date}>
                            <th scope="row" className="rounded-xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-3 py-2 text-left align-middle">
                              <span className="block text-[12px] font-bold text-slate-900">{formatShortDate(day.date)}</span>
                              <span className="mt-0.5 flex gap-2 text-[9px] font-bold tabular-nums text-slate-500"><span className="text-sky-700">M {day.male}</span><span className="text-rose-600">F {day.female}</span></span>
                            </th>
                            {REPORT_CATEGORIES.map((key) => <td key={key} className="p-0 align-middle"><GroupCategoryTile cell={day.byCategory[key]} max={dailyCategoryVerification.maxCell} compact /></td>)}
                            <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2.5 py-2 text-right align-middle text-white"><span className="block text-[15px] font-black leading-none tabular-nums">{day.total.toLocaleString()}</span><span className="mt-1 block text-[8px] font-bold tabular-nums text-sky-200">M{day.male} / F{day.female}</span></td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td className="rounded-xl bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-3 py-2 text-left text-white"><span className="block text-[9px] font-black uppercase tracking-[0.14em] text-sky-200">All days</span><span className="mt-0.5 flex gap-2 text-[8.5px] font-bold tabular-nums text-white/85"><span className="text-sky-200">M {dailyCategoryVerification.totals.male}</span><span className="text-rose-200">F {dailyCategoryVerification.totals.female}</span></span></td>
                          {REPORT_CATEGORIES.map((key) => {
                            const cell = dailyCategoryVerification.byCategory[key];
                            return <td key={key} className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-2 text-center text-white"><span className="block text-[14px] font-black leading-none tabular-nums">{cell.total.toLocaleString()}</span><span className="mt-1 block text-[8px] font-bold tabular-nums text-sky-200">M{cell.male} / F{cell.female}</span></td>;
                          })}
                          <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2.5 py-2 text-right text-white"><span className="block text-[16px] font-black leading-none tabular-nums">{dailyCategoryVerification.totals.total.toLocaleString()}</span><span className="mt-1 block text-[8px] font-semibold text-sky-200">verified</span></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <div className="space-y-2.5 sm:hidden" aria-label="Daily verification by category and gender cards">
                    {dailyCategoryVerification.days.map((day) => (
                      <div key={day.date} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="flex items-center justify-between gap-2"><span className="text-[12px] font-bold text-slate-900">{formatShortDate(day.date)}</span><span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-black tabular-nums text-white">{day.total.toLocaleString()} verified</span></div>
                        <div className="mt-2 grid grid-cols-2 gap-1.5">{REPORT_CATEGORIES.map((key) => <div key={key} className="rounded-xl border border-slate-100 bg-slate-50/70 p-1.5"><p className="mb-1 text-[8px] font-bold uppercase tracking-[0.1em] text-slate-500">{categoryLabel(key)}</p><GroupCategoryTile cell={day.byCategory[key]} max={dailyCategoryVerification.maxCell} compact /></div>)}</div>
                        <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[9px] font-bold tabular-nums text-slate-600"><span>Male <strong className="text-sky-700">{day.male}</strong></span><span>Female <strong className="text-rose-600">{day.female}</strong></span></div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </ReportCard>

            <ReportCard
              id="report-daily-headcount-gender-heading"
              icon={Users}
              title="Daily headcount by gender"
              subtitle="Highest message per category each day, summed into daily male and female headcount totals."
              badge={peakHeadcountGenderDay && peakHeadcountGenderDay.total > 0 ? <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700">Peak {peakHeadcountGenderDay.total.toLocaleString()} · {peakHeadcountGenderDay.dayLabel}</span> : undefined}
            >
              {dailyHeadcountGender.length === 0 ? (
                <EmptyPanel message="No headcount entries yet. The daily gender matrix will appear once attendance is recorded." />
              ) : (
                <>
                  <div className="hidden sm:block">
                    <table className="w-full table-fixed border-separate border-spacing-1.5 text-[11px]" aria-label="Daily headcount by gender and category">
                      <colgroup><col className="w-[16%]" /><col /><col /><col className="w-[15%]" /><col className="w-[31%]" /></colgroup>
                      <thead>
                        <tr className="bg-[#0b1f3a] text-white">
                          <th scope="col" className="rounded-xl px-3 py-2 text-left text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Day</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Male</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Female</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-right text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Total</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-left text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Category mix</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailyHeadcountGender.map((day) => (
                          <tr key={day.date}>
                            <th scope="row" className="rounded-xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-3 py-2 text-left align-middle">
                              <span className="block text-[12px] font-bold text-slate-900">{day.dayLabel}</span>
                              <span className="mt-0.5 block text-[9px] font-semibold text-slate-500">{formatShortDate(day.date)}</span>
                            </th>
                            <td className="p-0 align-middle"><GenderShareTile count={day.male} total={day.total} tone="sky" /></td>
                            <td className="p-0 align-middle"><GenderShareTile count={day.female} total={day.total} tone="rose" /></td>
                            <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2.5 py-2 text-right align-middle text-white"><span className="block text-[15px] font-black leading-none tabular-nums">{day.total.toLocaleString()}</span><span className="mt-1 block text-[8px] font-bold tabular-nums text-sky-200">M{day.male} / F{day.female}</span></td>
                            <td className="rounded-xl border border-slate-200 bg-slate-50/60 px-2 py-1.5 align-middle">
                              <div className="grid grid-cols-4 gap-1.5">
                                {REPORT_CATEGORIES.map((key) => <div key={key} className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-center"><span className="block text-[7.5px] font-bold uppercase tracking-[0.06em] text-slate-400">{categoryLabel(key)}</span><strong className="block text-[10px] font-black tabular-nums text-slate-900">{day.byCategory[key].total.toLocaleString()}</strong></div>)}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td className="rounded-xl bg-gradient-to-r from-[#0b1f3a] to-[#143a67] px-3 py-2 text-left text-white"><span className="block text-[9px] font-black uppercase tracking-[0.12em] text-sky-200">Daily peaks</span><span className="mt-0.5 block text-[8px] font-semibold text-sky-200/80">{dailyHeadcountGender.length} day{dailyHeadcountGender.length === 1 ? "" : "s"}</span></td>
                          <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-2 text-center text-white"><span className="block text-[14px] font-black tabular-nums">{headcountGenderTotals.male.toLocaleString()}</span><span className="mt-0.5 block text-[8px] font-semibold text-sky-200">male</span></td>
                          <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-2 text-center text-white"><span className="block text-[14px] font-black tabular-nums">{headcountGenderTotals.female.toLocaleString()}</span><span className="mt-0.5 block text-[8px] font-semibold text-sky-200">female</span></td>
                          <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2.5 py-2 text-right text-white"><span className="block text-[16px] font-black tabular-nums">{headcountGenderTotals.total.toLocaleString()}</span><span className="mt-0.5 block text-[8px] font-semibold text-sky-200">total</span></td>
                          <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#143a67] px-2 py-1.5 text-white"><div className="grid grid-cols-4 gap-1.5">{REPORT_CATEGORIES.map((key) => <div key={key} className="rounded-lg bg-white/10 px-1.5 py-1 text-center"><span className="block text-[7.5px] font-bold uppercase tracking-[0.06em] text-sky-200">{categoryLabel(key)}</span><strong className="block text-[10px] font-black tabular-nums">{headcountGenderTotals.byCategory[key].toLocaleString()}</strong></div>)}</div></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <div className="space-y-2.5 sm:hidden" aria-label="Daily headcount by gender cards">
                    {dailyHeadcountGender.map((day) => (
                      <div key={day.date} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="flex items-center justify-between gap-2"><span className="text-[12px] font-bold text-slate-900">{day.dayLabel} · {formatShortDate(day.date)}</span><span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-black tabular-nums text-white">{day.total.toLocaleString()}</span></div>
                        <div className="mt-2 grid grid-cols-2 gap-1.5"><GenderShareTile count={day.male} total={day.total} tone="sky" /><GenderShareTile count={day.female} total={day.total} tone="rose" /></div>
                        <div className="mt-2 grid grid-cols-4 gap-1">{REPORT_CATEGORIES.map((key) => <div key={key} className="rounded-lg border border-slate-200 bg-slate-50 px-1 py-1 text-center"><span className="block text-[7px] font-bold uppercase text-slate-400">{categoryLabel(key)}</span><strong className="text-[10px] font-black tabular-nums text-slate-900">{day.byCategory[key].total}</strong></div>)}</div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Each day keeps the highest message headcount per category (repeated message numbers counted once), then sums categories — matching the Highest daily headcount chart.</p>
                </>
              )}
            </ReportCard>

            <ReportCard
              id="report-converts-visitors-heading"
              icon={UserPlus}
              title="Daily converts & visitors"
              subtitle="Daily altar call converts and visitors, each with male and female splits."
              badge={<span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700">{altarCall.total.toLocaleString()} converts · {visitors.total.toLocaleString()} visitors</span>}
            >
              {convertVisitorDays.length === 0 ? (
                <EmptyPanel message="No converts or visitors recorded yet. Daily totals will appear here as headcount entries are recorded." />
              ) : (
                <>
                  <div className="hidden sm:block">
                    <table className="w-full table-fixed border-separate border-spacing-1.5 text-[11px]" aria-label="Daily converts and visitors by gender">
                      <colgroup><col className="w-[16%]" />{["cM", "cF", "cT", "vM", "vF", "vT"].map((key) => <col key={key} />)}</colgroup>
                      <thead>
                        <tr className="bg-[#0b1f3a] text-white">
                          <th scope="col" className="rounded-xl px-3 py-2 text-left text-[9px] font-black uppercase tracking-[0.14em] text-sky-100">Day</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.12em] text-emerald-100">Converts M</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.12em] text-emerald-100">Converts F</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.12em] text-emerald-100">Converts</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.12em] text-sky-100">Visitors M</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.12em] text-sky-100">Visitors F</th>
                          <th scope="col" className="rounded-xl px-2 py-2 text-center text-[9px] font-black uppercase tracking-[0.12em] text-sky-100">Visitors</th>
                        </tr>
                      </thead>
                      <tbody>
                        {convertVisitorDays.map((day) => (
                          <tr key={day.date}>
                            <th scope="row" className="rounded-xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-3 py-2 text-left align-middle"><span className="block text-[12px] font-bold text-slate-900">{formatShortDate(day.date)}</span><span className="mt-0.5 block text-[9px] font-semibold text-slate-500">{formatLongDate(day.date).split(",")[0]}</span></th>
                            <td className="rounded-xl border border-emerald-100 bg-emerald-50/50 px-2 py-2 text-center text-[13px] font-black tabular-nums text-sky-700">{day.converts.male.toLocaleString()}</td>
                            <td className="rounded-xl border border-emerald-100 bg-emerald-50/50 px-2 py-2 text-center text-[13px] font-black tabular-nums text-rose-600">{day.converts.female.toLocaleString()}</td>
                            <td className="rounded-xl bg-gradient-to-b from-[#065f46] to-[#0b1f3a] px-2 py-2 text-center text-[13px] font-black tabular-nums text-white">{day.converts.total.toLocaleString()}</td>
                            <td className="rounded-xl border border-sky-100 bg-sky-50/50 px-2 py-2 text-center text-[13px] font-black tabular-nums text-sky-700">{day.visitors.male.toLocaleString()}</td>
                            <td className="rounded-xl border border-sky-100 bg-sky-50/50 px-2 py-2 text-center text-[13px] font-black tabular-nums text-rose-600">{day.visitors.female.toLocaleString()}</td>
                            <td className="rounded-xl bg-gradient-to-b from-[#0b1f3a] to-[#1d4ed8] px-2 py-2 text-center text-[13px] font-black tabular-nums text-white">{day.visitors.total.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td className="rounded-xl bg-[#0b1f3a] px-3 py-2 text-left text-[9px] font-black uppercase tracking-[0.12em] text-sky-200">All days</td>
                          <td className="rounded-xl bg-[#0b1f3a] px-2 py-2 text-center text-[13px] font-black tabular-nums text-sky-200">{altarCall.male.toLocaleString()}</td>
                          <td className="rounded-xl bg-[#0b1f3a] px-2 py-2 text-center text-[13px] font-black tabular-nums text-rose-200">{altarCall.female.toLocaleString()}</td>
                          <td className="rounded-xl bg-[#0b1f3a] px-2 py-2 text-center text-[13px] font-black tabular-nums text-white">{altarCall.total.toLocaleString()}</td>
                          <td className="rounded-xl bg-[#0b1f3a] px-2 py-2 text-center text-[13px] font-black tabular-nums text-sky-200">{visitors.male.toLocaleString()}</td>
                          <td className="rounded-xl bg-[#0b1f3a] px-2 py-2 text-center text-[13px] font-black tabular-nums text-rose-200">{visitors.female.toLocaleString()}</td>
                          <td className="rounded-xl bg-[#0b1f3a] px-2 py-2 text-center text-[13px] font-black tabular-nums text-white">{visitors.total.toLocaleString()}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <div className="space-y-2.5 sm:hidden" aria-label="Daily converts and visitors cards">
                    {convertVisitorDays.map((day) => (
                      <div key={day.date} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="flex items-center justify-between gap-2"><span className="text-[12px] font-bold text-slate-900">{formatShortDate(day.date)}</span><span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-black tabular-nums text-white">{day.converts.total + day.visitors.total} total</span></div>
                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-2 text-center"><p className="text-[8px] font-bold uppercase text-emerald-700">Converts</p><p className="text-[11px] font-bold tabular-nums text-slate-900">M {day.converts.male} · F {day.converts.female}</p><strong className="text-[15px] font-black tabular-nums text-slate-950">{day.converts.total.toLocaleString()}</strong></div>
                          <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-2 text-center"><p className="text-[8px] font-bold uppercase text-sky-700">Visitors</p><p className="text-[11px] font-bold tabular-nums text-slate-900">M {day.visitors.male} · F {day.visitors.female}</p><strong className="text-[15px] font-black tabular-nums text-slate-950">{day.visitors.total.toLocaleString()}</strong></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </ReportCard>
          </section>

          <section aria-labelledby="report-charts-heading" className="space-y-3">
            <SectionHeading id="report-charts-heading" icon={LayoutGrid} title="Attendance & community" hint="Baptism, daily converts and visitors, membership split and verified age groups" />
            <ReportCard id="report-baptism-heading" icon={Droplets} title="Baptism breakdown" subtitle="Recorded baptisms by category with male and female totals." badge={<span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700">{baptism.total.toLocaleString()} baptised</span>}>
              {baptism.total === 0 ? (
                <EmptyPanel message="No baptism counts recorded yet. Enter them in the Baptism tab on the Headcount page." />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {REPORT_CATEGORIES.map((key) => {
                    const totals = baptism.byCategory[key];
                    return (
                      <div key={key} className="rounded-xl border border-[var(--border)] bg-slate-50/60 px-3.5 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{categoryLabel(key)}</span>
                          <strong className="text-sm font-black tabular-nums text-slate-950">{totals.total.toLocaleString()}</strong>
                        </div>
                        <p className="mt-1.5 flex items-center justify-between text-[10px] font-bold tabular-nums">
                          <span className="text-sky-700">Male {totals.male.toLocaleString()}</span>
                          <span className="text-rose-600">Female {totals.female.toLocaleString()}</span>
                        </p>
                        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                          <div className="bg-gradient-to-r from-sky-400 to-blue-600" style={{ width: `${share(totals.male, totals.total)}%` }} />
                          <div className="bg-gradient-to-r from-rose-400 to-rose-500" style={{ width: `${share(totals.female, totals.total)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ReportCard>
            <div className="report-community-grid grid gap-4 xl:grid-cols-2">
              <ReportCard id="report-altar-heading" icon={Flame} title="Altar call breakdown" subtitle="Male and female responses recorded across headcount messages." badge={<span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">{altarCall.total.toLocaleString()} total</span>}>
                {altarCall.total === 0 ? (
                  <EmptyPanel message="No altar call responses recorded yet. Male and female totals will appear here as headcount entries are recorded." />
                ) : (
                  <>
                    <MaleFemaleTiles male={altarCall.male} female={altarCall.female} total={altarCall.total} />
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      {REPORT_CATEGORIES.map((key) => {
                        const totals = altarCall.byCategory[key];
                        return (
                          <div key={key} className="rounded-xl border border-[var(--border)] bg-slate-50/50 px-3 py-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-500 sm:text-[10px]">{categoryLabel(key)}</span>
                              <span className="text-[11px] font-bold tabular-nums text-slate-900">{totals.total.toLocaleString()}</span>
                            </div>
                            <p className="mt-1 text-[10px] font-medium text-slate-500">Male <strong className="tabular-nums text-blue-700">{totals.male.toLocaleString()}</strong> · Female <strong className="tabular-nums text-rose-600">{totals.female.toLocaleString()}</strong></p>
                          </div>
                        );
                      })}
                    </div>
                    {altarCall.byDay.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:text-[10px]">Daily altar calls</p>
                        <div className="space-y-1.5">
                          {altarCall.byDay.map((day) => (
                            <div key={day.date} className="rounded-xl border border-[var(--border)] bg-slate-50/50 px-3 py-2.5">
                              <div className="flex items-center justify-between gap-3 text-[11px] tabular-nums">
                                <span className="font-semibold text-slate-600">{formatShortDate(day.date)}</span>
                                <span className="flex items-center gap-3">
                                  <span className="text-blue-700">M <strong>{day.male.toLocaleString()}</strong></span>
                                  <span className="text-rose-600">F <strong>{day.female.toLocaleString()}</strong></span>
                                  <span className="w-8 text-right font-bold text-slate-900">{day.total.toLocaleString()}</span>
                                </span>
                              </div>
                              <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                                <div className="bg-gradient-to-r from-sky-400 to-blue-600" style={{ width: `${share(day.male, day.total)}%` }} />
                                <div className="bg-gradient-to-r from-rose-400 to-rose-500" style={{ width: `${share(day.female, day.total)}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <p className="mt-3 text-[10px] leading-relaxed text-slate-400">Repeated message numbers for the same category and day are counted once, matching the headcount rule.</p>
                  </>
                )}
              </ReportCard>

              <ReportCard id="report-visitors-heading" icon={UserPlus} title="Visitors breakdown" subtitle="Male and female visitors recorded across headcount messages." badge={<span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700">{visitors.total.toLocaleString()} total</span>}>
                {visitors.total === 0 ? (
                  <EmptyPanel message="No visitors recorded yet. Visitor male and female totals will appear here as headcount entries are recorded." />
                ) : (
                  <>
                    <MaleFemaleTiles male={visitors.male} female={visitors.female} total={visitors.total} />
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      {REPORT_CATEGORIES.map((key) => {
                        const totals = visitors.byCategory[key];
                        return (
                          <div key={key} className="rounded-xl border border-[var(--border)] bg-slate-50/50 px-3 py-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-500 sm:text-[10px]">{categoryLabel(key)}</span>
                              <span className="text-[11px] font-bold tabular-nums text-slate-900">{totals.total.toLocaleString()}</span>
                            </div>
                            <p className="mt-1 text-[10px] font-medium text-slate-500">Male <strong className="tabular-nums text-blue-700">{totals.male.toLocaleString()}</strong> · Female <strong className="tabular-nums text-rose-600">{totals.female.toLocaleString()}</strong></p>
                          </div>
                        );
                      })}
                    </div>
                    {visitors.byDay.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:text-[10px]">Daily visitors</p>
                        <div className="space-y-1.5">
                          {visitors.byDay.map((day) => (
                            <div key={day.date} className="rounded-xl border border-[var(--border)] bg-slate-50/50 px-3 py-2.5">
                              <div className="flex items-center justify-between gap-3 text-[11px] tabular-nums">
                                <span className="font-semibold text-slate-600">{formatShortDate(day.date)}</span>
                                <span className="flex items-center gap-3">
                                  <span className="text-blue-700">M <strong>{day.male.toLocaleString()}</strong></span>
                                  <span className="text-rose-600">F <strong>{day.female.toLocaleString()}</strong></span>
                                  <span className="w-8 text-right font-bold text-slate-900">{day.total.toLocaleString()}</span>
                                </span>
                              </div>
                              <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                                <div className="bg-gradient-to-r from-sky-400 to-blue-600" style={{ width: `${share(day.male, day.total)}%` }} />
                                <div className="bg-gradient-to-r from-rose-400 to-rose-500" style={{ width: `${share(day.female, day.total)}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <p className="mt-3 text-[10px] leading-relaxed text-slate-400">Visitor totals are captured with headcount entries and follow the same repeated-message deduplication rule.</p>
                  </>
                )}
              </ReportCard>
            </div>

            <div className="report-community-grid grid gap-4 xl:grid-cols-2">
              <ReportCard id="report-membership-heading" icon={Users} title="Verified Members vs Non-Members" subtitle="All role statuses except Non-Member are grouped as Members." badge={<span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700">{membership.total.toLocaleString()} verified</span>}>
                {membership.total === 0 ? (
                  <EmptyPanel message="No verified attendees yet. The Members vs Non-Members split will appear once verifications are recorded." />
                ) : (
                  <>
                    <div className="report-donut h-52 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={membershipData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={54} outerRadius={82} paddingAngle={3} isAnimationActive={false}>
                            {membershipData.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                            <Label position="center" content={(props) => <DonutCenterLabel viewBox={(props as { viewBox?: { cx?: number; cy?: number } }).viewBox} total={membership.total} caption="VERIFIED" />} />
                          </Pie>
                          <Tooltip formatter={(value, name) => [Number(value).toLocaleString(), String(name)]} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", boxShadow: "0 20px 40px -20px rgba(15,23,42,.35)", background: "#ffffff" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-3 grid gap-2">
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-slate-50/50 px-3.5 py-2.5">
                        <span className="flex items-center gap-2 text-[11px] font-semibold text-slate-700"><span className="h-2.5 w-2.5 rounded-full bg-[var(--secondary)]" aria-hidden="true" />Members</span>
                        <span className="flex items-baseline gap-2 tabular-nums"><strong className="text-sm font-black text-slate-950">{membership.members.toLocaleString()}</strong><span className="text-[10px] font-semibold text-slate-400">{share(membership.members, membership.total)}%</span></span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-slate-50/50 px-3.5 py-2.5">
                        <span className="flex items-center gap-2 text-[11px] font-semibold text-slate-700"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden="true" />Non-Members</span>
                        <span className="flex items-baseline gap-2 tabular-nums"><strong className="text-sm font-black text-slate-950">{membership.nonMembers.toLocaleString()}</strong><span className="text-[10px] font-semibold text-slate-400">{share(membership.nonMembers, membership.total)}%</span></span>
                      </div>
                    </div>
                    <p className="mt-3 text-[10px] leading-relaxed text-slate-400">Members include every department/role (Member, Choristor, Usher, Pastor, etc.); only explicit Non-Member entries are shown separately.</p>
                  </>
                )}
              </ReportCard>

              <ReportCard id="report-age-heading" icon={UserCheck} title="Verification by age group" subtitle="Share of verified attendees in each age bracket." badge={<span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700">{verified.total.toLocaleString()} verified</span>}>
                {ageGroups.length === 0 ? (
                  <EmptyPanel message="No verified attendees yet. Age-group distribution will appear once verifications are recorded." />
                ) : (
                  <div className="space-y-4">
                    {ageGroups.map((group) => (
                      <div key={group.name} className="report-age-row grid grid-cols-[minmax(0,6.25rem)_minmax(0,1fr)_auto] items-center gap-2.5 sm:grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto]">
                        <span className="truncate text-[11px] font-semibold text-slate-600" title={group.name}>{group.name}</span>
                        <div className="h-3 overflow-hidden rounded-full bg-slate-100 shadow-inner" aria-hidden="true">
                          <div className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600" style={{ width: `${Math.max(2, (group.count / maxAgeCount) * 100)}%` }} />
                        </div>
                        <span className="flex min-w-[3.5rem] items-baseline justify-end gap-1.5 text-[11px] tabular-nums">
                          <strong className="font-bold text-slate-900">{group.count.toLocaleString()}</strong>
                          <span className="w-10 text-right text-[10px] font-semibold text-slate-400">{group.percent}%</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-5 rounded-xl border border-[var(--border)] bg-slate-50/60 px-3.5 py-3 text-[10px] leading-relaxed text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-700"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />Data note</span>{" "}
                  Counts reflect current verified records only; reversals are removed immediately from every figure on this report.
                </div>
              </ReportCard>
            </div>
          </section>

          <footer className="flex flex-col gap-1 border-t border-[var(--border)] px-1 pb-2 pt-4 text-[10px] leading-relaxed text-slate-400 print:pb-0">
            <p>Generated from live registration, verification and headcount records · December 2026 Retreat · {formatGenerated(report?.generatedAt)}</p>
            <p>Confidential — for internal leadership review.</p>
          </footer>
        </>
      )}
      </div>
      {report && <ReportPrintDocument report={report} date={effectiveDate} />}
      {preparingPrint && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/70 backdrop-blur-sm print:hidden" role="status" aria-live="polite">
          <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xl"><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />Preparing PDF…</div>
        </div>
      )}
    </div>
  );
}
