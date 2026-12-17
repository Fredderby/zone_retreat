import type { LucideIcon } from "lucide-react";

type MetricConfig = {
  iconClass: string;
  iconTone: string;
  glowClass: string;
  barClass: string;
  pillClass: string;
};

const CONFIG: Record<string, MetricConfig> = {
  total: { iconClass: "bg-gradient-to-br from-sky-500 to-blue-600 shadow-sky-500/35", iconTone: "text-white", glowClass: "from-sky-400/20", barClass: "bg-gradient-to-r from-sky-400 to-blue-600", pillClass: "bg-sky-50 text-sky-700 border-sky-200/70" },
  verified: { iconClass: "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/35", iconTone: "text-white", glowClass: "from-emerald-400/20", barClass: "bg-gradient-to-r from-emerald-400 to-teal-600", pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
  pending: { iconClass: "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/35", iconTone: "text-white", glowClass: "from-amber-400/20", barClass: "bg-gradient-to-r from-amber-400 to-orange-600", pillClass: "bg-amber-50 text-amber-700 border-amber-200/80" },
  male: { iconClass: "bg-gradient-to-br from-blue-500 to-indigo-600 shadow-blue-500/35", iconTone: "text-white", glowClass: "from-blue-400/20", barClass: "bg-gradient-to-r from-blue-400 to-indigo-600", pillClass: "bg-blue-50 text-blue-700 border-blue-200/70" },
  female: { iconClass: "bg-gradient-to-br from-rose-500 to-pink-600 shadow-rose-500/35", iconTone: "text-white", glowClass: "from-rose-400/20", barClass: "bg-gradient-to-r from-rose-400 to-pink-600", pillClass: "bg-rose-50 text-rose-700 border-rose-200/70" },
  full: { iconClass: "bg-gradient-to-br from-emerald-500 to-cyan-600 shadow-emerald-500/35", iconTone: "text-white", glowClass: "from-emerald-400/20", barClass: "bg-gradient-to-r from-emerald-400 to-cyan-600", pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
  partial: { iconClass: "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/35", iconTone: "text-white", glowClass: "from-amber-400/20", barClass: "bg-gradient-to-r from-amber-400 to-orange-600", pillClass: "bg-amber-50 text-amber-700 border-amber-200/80" },
  dependants: { iconClass: "bg-gradient-to-br from-violet-500 to-purple-600 shadow-violet-500/35", iconTone: "text-white", glowClass: "from-violet-400/20", barClass: "bg-gradient-to-r from-violet-400 to-purple-600", pillClass: "bg-violet-50 text-violet-700 border-violet-200/70" },
  dietary: { iconClass: "bg-gradient-to-br from-red-500 to-rose-600 shadow-red-500/35", iconTone: "text-white", glowClass: "from-red-400/20", barClass: "bg-gradient-to-r from-red-400 to-rose-600", pillClass: "bg-red-50 text-red-700 border-red-200/70" },
          accommodation: { iconClass: "bg-gradient-to-br from-indigo-500 to-blue-600 shadow-indigo-500/35", iconTone: "text-white", glowClass: "from-indigo-400/20", barClass: "bg-gradient-to-r from-indigo-400 to-blue-600", pillClass: "bg-indigo-50 text-indigo-700 border-indigo-200/70" },
  assistance: { iconClass: "bg-gradient-to-br from-fuchsia-500 to-purple-600 shadow-fuchsia-500/35", iconTone: "text-white", glowClass: "from-fuchsia-400/20", barClass: "bg-gradient-to-r from-fuchsia-400 to-purple-600", pillClass: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/70" },
  records: { iconClass: "bg-gradient-to-br from-cyan-500 to-sky-600 shadow-cyan-500/35", iconTone: "text-white", glowClass: "from-cyan-400/20", barClass: "bg-gradient-to-r from-cyan-400 to-sky-600", pillClass: "bg-cyan-50 text-cyan-700 border-cyan-200/70" },
  page: { iconClass: "bg-gradient-to-br from-violet-500 to-purple-600 shadow-violet-500/35", iconTone: "text-white", glowClass: "from-violet-400/20", barClass: "bg-gradient-to-r from-violet-400 to-purple-600", pillClass: "bg-violet-50 text-violet-700 border-violet-200/70" },
  sync: { iconClass: "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/35", iconTone: "text-white", glowClass: "from-emerald-400/20", barClass: "bg-gradient-to-r from-emerald-400 to-teal-600", pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
  valid: { iconClass: "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/35", iconTone: "text-white", glowClass: "from-emerald-400/20", barClass: "bg-gradient-to-r from-emerald-400 to-teal-600", pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
  invalid: { iconClass: "bg-gradient-to-br from-red-500 to-rose-600 shadow-red-500/35", iconTone: "text-white", glowClass: "from-red-400/20", barClass: "bg-gradient-to-r from-red-400 to-rose-600", pillClass: "bg-red-50 text-red-700 border-red-200/70" },
  likelynew: { iconClass: "bg-gradient-to-br from-emerald-500 to-cyan-600 shadow-emerald-500/35", iconTone: "text-white", glowClass: "from-emerald-400/20", barClass: "bg-gradient-to-r from-emerald-400 to-cyan-600", pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
  adult: { iconClass: "bg-gradient-to-br from-sky-500 to-blue-600 shadow-sky-500/35", iconTone: "text-white", glowClass: "from-sky-400/20", barClass: "bg-gradient-to-r from-sky-400 to-blue-600", pillClass: "bg-sky-50 text-sky-700 border-sky-200/70" },
  youth: { iconClass: "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/35", iconTone: "text-white", glowClass: "from-emerald-400/20", barClass: "bg-gradient-to-r from-emerald-400 to-teal-600", pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
  children: { iconClass: "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/35", iconTone: "text-white", glowClass: "from-amber-400/20", barClass: "bg-gradient-to-r from-amber-400 to-orange-600", pillClass: "bg-amber-50 text-amber-700 border-amber-200/80" },
  campus: { iconClass: "bg-gradient-to-br from-violet-500 to-purple-600 shadow-violet-500/35", iconTone: "text-white", glowClass: "from-violet-400/20", barClass: "bg-gradient-to-r from-violet-400 to-purple-600", pillClass: "bg-violet-50 text-violet-700 border-violet-200/70" },
};

function getConfig(title: string): MetricConfig {
  const key = title.toLowerCase().replace(/[^a-z]/g, "");
  if (key.includes("verifiedattendees") || key.includes("verified") && !key.includes("pending")) return CONFIG.verified;
  if (key.includes("pending")) return CONFIG.pending;
  if (key.includes("female")) return CONFIG.female;
  if (key.includes("male")) return CONFIG.male;
  if (key.includes("fullretreat") || key.includes("full")) return CONFIG.full;
  if (key.includes("partial")) return CONFIG.partial;
  if (key.includes("dependant")) return CONFIG.dependants;
  if (key.includes("dietary")) return CONFIG.dietary;
  if (key.includes("accommodation")) return CONFIG.accommodation;
  if (key.includes("assistance")) return CONFIG.assistance;
  if (key.includes("resultwindow") || key.includes("pageof") || key.includes("onthispage")) return CONFIG.page;
  if (key.includes("livesync") || key.includes("sync")) return CONFIG.sync;
  if (key.includes("validrows") || key.includes("valid")) return CONFIG.valid;
  if (key.includes("invalid")) return CONFIG.invalid;
  if (key.includes("likelynew") || key.includes("imported")) return CONFIG.likelynew;
  if (key.includes("administrator")) return CONFIG.verified;
  if (key.includes("columns") || key.includes("mapped")) return CONFIG.total;
  if (key.includes("maxadult") || key.includes("adult")) return CONFIG.adult;
  if (key.includes("maxyouth") || key.includes("youth")) return CONFIG.youth;
  if (key.includes("maxchildren") || key.includes("children")) return CONFIG.children;
  if (key.includes("maxcampus") || key.includes("campus")) return CONFIG.campus;
  if (key.includes("recorded") || key.includes("matching") || key.includes("total")) return CONFIG.records;
  return CONFIG.total;
}

export function StatCard({ title, value, displayValue, icon: Icon, percentage, hint, loading = false }: { title: string; value: number; displayValue?: string; icon: LucideIcon; percentage?: number; hint?: string; loading?: boolean }) {
  const config = getConfig(title);
  const pct = percentage === undefined ? undefined : Math.max(0, Math.min(100, percentage));

  if (loading) {
    return <div className="group relative overflow-hidden rounded-[1.05rem] border border-[var(--border)] bg-white p-3.5 shadow-[0_16px_40px_-28px_rgba(15,31,51,.35)] sm:rounded-[1.35rem] sm:p-5" aria-busy="true" role="status" aria-label="Loading metric"><div className="pointer-events-none absolute -right-14 -top-14 h-32 w-32 rounded-full bg-gradient-to-br from-sky-400/20 to-transparent blur-2xl" /><div className="relative mb-3 flex items-start justify-between gap-2 sm:mb-5 sm:gap-3"><div className="h-4 w-20 animate-pulse rounded-full bg-slate-100 sm:w-28" /><div className="h-9 w-9 rounded-[0.9rem] bg-slate-100 sm:h-12 sm:w-12 sm:rounded-[1.1rem]" /></div><div className="h-8 w-16 animate-pulse rounded-xl bg-slate-100 sm:h-10 sm:w-24" /><div className="mt-3 h-2 w-full rounded-full bg-slate-100 sm:mt-5 sm:h-2.5" /></div>;
  }

  return (
    <article tabIndex={0} className="group relative overflow-hidden rounded-[1.05rem] border border-[var(--border)] bg-white p-3.5 shadow-[0_18px_45px_-30px_rgba(15,31,51,.38)] outline-none backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-sky-200 hover:shadow-[0_26px_60px_-30px_rgba(15,31,51,.48)] focus-visible:ring-4 focus-visible:ring-sky-100 sm:rounded-[1.35rem] sm:p-5" aria-labelledby={`metric-title-${title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`}>
      <div className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${config.barClass}`} aria-hidden="true" />
      <div className={`pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full bg-gradient-to-br ${config.glowClass} blur-2xl transition-opacity duration-300 group-hover:opacity-100`} aria-hidden="true" />
      <div className="relative">
        <div className="mb-3 flex items-start justify-between gap-2 sm:mb-5 sm:gap-3">
          <div className="min-w-0">
            <p id={`metric-title-${title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`} className="line-clamp-2 text-[9px] font-bold uppercase leading-4 tracking-[0.12em] text-slate-500 transition-colors group-hover:text-slate-700 sm:text-[10px] sm:tracking-[0.14em]" title={title}>{title}</p>
            <span className={`mt-2 hidden items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold sm:inline-flex ${config.pillClass}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{percentage !== undefined ? "Of all registrations" : "Live record"}</span>
          </div>
          <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.9rem] shadow-lg transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 sm:h-12 sm:w-12 sm:rounded-[1.15rem] ${config.iconClass}`} aria-hidden="true">
            <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${config.iconTone}`} strokeWidth={2.25} />
            <span className="pointer-events-none absolute inset-x-2 top-1.5 h-px rounded-full bg-white/70" aria-hidden="true" />
          </span>
        </div>

        <p className="text-[1.6rem] font-black leading-none tracking-[-0.045em] text-slate-950 [font-variant-numeric:tabular-nums] transition-colors duration-300 group-hover:text-sky-950 sm:text-[2.55rem]" aria-label={`${displayValue ?? value.toLocaleString()} ${title}`}>{displayValue ?? value.toLocaleString()}</p>

        <div className="mt-3 sm:mt-5">
          <div className="mb-2 flex items-center justify-between gap-2 text-[10px] sm:text-[11px]"><span className="min-w-0 truncate font-semibold text-slate-500">{hint ?? "Live from registration records"}</span>{pct !== undefined && <strong className="shrink-0 font-bold tabular-nums text-slate-700">{pct}%</strong>}</div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100 shadow-inner sm:h-2.5" role="presentation" aria-hidden="true"><div className={`h-full rounded-full transition-[width] duration-700 ease-out ${config.barClass}`} style={{ width: `${pct ?? 100}%` }} /></div>
        </div>
      </div>
    </article>
  );
}
