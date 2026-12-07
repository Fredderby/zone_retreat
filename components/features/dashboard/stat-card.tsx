import type { LucideIcon } from "lucide-react";

const gradientConfigs = {
  total: { from: "from-sky-500", to: "to-sky-600", bg: "bg-sky-500/10", border: "border-sky-200/50", iconBg: "bg-sky-500/20" },
  verified: { from: "from-emerald-500", to: "to-emerald-600", bg: "bg-emerald-500/10", border: "border-emerald-200/50", iconBg: "bg-emerald-500/20" },
  pending: { from: "from-amber-500", to: "to-amber-600", bg: "bg-amber-500/10", border: "border-amber-200/50", iconBg: "bg-amber-500/20" },
  male: { from: "from-blue-500", to: "to-blue-600", bg: "bg-blue-500/10", border: "border-blue-200/50", iconBg: "bg-blue-500/20" },
  female: { from: "from-rose-500", to: "to-rose-600", bg: "bg-rose-500/10", border: "border-rose-200/50", iconBg: "bg-rose-500/20" },
  full: { from: "from-emerald-500", to: "to-teal-600", bg: "bg-emerald-500/10", border: "border-emerald-200/50", iconBg: "bg-emerald-500/20" },
  partial: { from: "from-amber-500", to: "to-orange-600", bg: "bg-amber-500/10", border: "border-amber-200/50", iconBg: "bg-amber-500/20" },
  dependants: { from: "from-purple-500", to: "to-purple-600", bg: "bg-purple-500/10", border: "border-purple-200/50", iconBg: "bg-purple-500/20" },
  dietary: { from: "from-red-500", to: "to-rose-600", bg: "bg-red-500/10", border: "border-red-200/50", iconBg: "bg-red-500/20" },
  accommodation: { from: "from-indigo-500", to: "to-indigo-600", bg: "bg-indigo-500/10", border: "border-indigo-200/50", iconBg: "bg-indigo-500/20" },
  assistance: { from: "from-violet-500", to: "to-purple-600", bg: "bg-violet-500/10", border: "border-violet-200/50", iconBg: "bg-violet-500/20" },
  default: { from: "from-sky-500", to: "to-sky-600", bg: "bg-sky-500/10", border: "border-sky-200/50", iconBg: "bg-sky-500/20" },
};

function getGradientConfig(title: string) {
  const key = title.toLowerCase().replace(/\s+/g, "");
  if (key.includes("total")) return gradientConfigs.total;
  if (key.includes("verified")) return gradientConfigs.verified;
  if (key.includes("pending")) return gradientConfigs.pending;
  if (key.includes("male")) return gradientConfigs.male;
  if (key.includes("female")) return gradientConfigs.female;
  if (key.includes("full")) return gradientConfigs.full;
  if (key.includes("partial")) return gradientConfigs.partial;
  if (key.includes("dependant")) return gradientConfigs.dependants;
  if (key.includes("dietary")) return gradientConfigs.dietary;
  if (key.includes("accommodation")) return gradientConfigs.accommodation;
  if (key.includes("assistance")) return gradientConfigs.assistance;
  return gradientConfigs.default;
}

export function StatCard({ title, value, icon: Icon, percentage, hint, loading = false }: { title: string; value: number; icon: LucideIcon; percentage?: number; hint?: string; loading?: boolean }) {
  const config = getGradientConfig(title);
  const isPositive = percentage !== undefined && percentage >= 50;
  
  return (
    <div className="relative premium-card premium-card-hover group p-5 overflow-hidden" aria-busy={loading}>
      {/* Subtle animated background glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-transparent group-hover:from-sky-500/5 group-hover:to-transparent transition-all duration-500" />
      
      {/* Top accent bar */}
      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-current to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${config.from} via-${config.to.replace("to-", "")} to-transparent`} />
      
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase leading-4 tracking-[0.13em] text-slate-500 group-hover:text-sky-600 transition-colors">{title}</p>
        </div>
        <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-300 ${config.border} ${config.iconBg} group-hover:scale-110 group-hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.12)]`}>
          <Icon className="h-5 w-5 text-sky-600 group-hover:text-sky-700 transition-colors" />
          {/* Icon glow effect */}
          <div className={`absolute inset-0 rounded-xl bg-gradient-to-br from-transparent via-current/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${config.from} via-transparent ${config.to} to-transparent`} />
        </div>
      </div>
      
      {loading ? (
        <div className="mt-4 space-y-3">
          <div className="h-8 w-3/4 animate-pulse rounded-lg bg-slate-100/50" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100/50" />
        </div>
      ) : (
        <>
          <div className="mt-4">
            <p className="text-[2.1rem] font-bold leading-none tracking-[-0.03em] text-slate-950 group-hover:text-sky-700 transition-colors duration-200">
              {value.toLocaleString()}
            </p>
          </div>
          <div className="mt-3 flex items-center gap-2">
            {percentage !== undefined ? (
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold tracking-[0.05em] ${isPositive ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-amber-50 text-amber-700 border border-amber-100"}`}>
                <span className="relative flex h-1.5 w-1.5 rounded-full" style={{ backgroundColor: isPositive ? "#10b981" : "#f59e0b" }} />
                <span className="font-semibold">{percentage}%</span>
                <span className="text-[10px] text-slate-500 font-normal">{hint ?? "of total"}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-sky-600 text-[10px] font-medium">
                <span className="relative flex h-1.5 w-1.5 rounded-full bg-sky-500 animate-pulse" />
                <span>{hint ?? "Live from registration records"}</span>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}