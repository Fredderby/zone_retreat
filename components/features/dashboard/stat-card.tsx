import type { LucideIcon } from "lucide-react";

export function StatCard({ title, value, icon: Icon, percentage, hint }: { title: string; value: number; icon: LucideIcon; percentage?: number; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3"><p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">{title}</p><div className="rounded-lg bg-slate-50 p-2 text-[#0b1f3a]"><Icon className="h-4 w-4" /></div></div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{value.toLocaleString()}</p>
      <p className="mt-1 text-xs text-slate-500">{percentage === undefined ? hint ?? "Live from registration records" : <span className={percentage >= 50 ? "font-semibold text-green-700" : "text-amber-700"}>{percentage}% {hint ?? "of total"}</span>}</p>
    </div>
  );
}
