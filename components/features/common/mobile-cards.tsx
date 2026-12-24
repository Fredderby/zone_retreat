"use client";

/* Hallmark · genre: modern-minimal · macrostructure: Workbench · theme: project-blue · enrichment: none · contrast: pass (40–41) · responsive: pass (34, 49–53) */
/* Hallmark · pre-emit critique: P5 H4 E5 S4 R5 V4 */
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, LoaderCircle } from "lucide-react";

export type MobileCardField = { label: string; value: ReactNode; breakAll?: boolean };

const BADGE_TONES = {
  emerald: { pill: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  amber: { pill: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  blue: { pill: "border-sky-200 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  rose: { pill: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500" },
  violet: { pill: "border-violet-200 bg-violet-50 text-violet-700", dot: "bg-violet-500" },
  slate: { pill: "border-slate-200 bg-slate-50 text-slate-600", dot: "bg-slate-400" },
} as const;

export type BadgeTone = keyof typeof BADGE_TONES;

export function MobileBadge({ tone = "slate", children }: { tone?: BadgeTone; children: ReactNode }) {
  const colors = BADGE_TONES[tone];
  return <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${colors.pill}`}><span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${colors.dot}`} />{children}</span>;
}

export function MobileCardList({ label, children }: { label: string; children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:hidden" aria-label={label}>{children}</div>;
}

export function MobileCardToolbar({ children }: { children: ReactNode }) {
  return <div className="col-span-full flex flex-wrap items-center justify-between gap-2 rounded-[1rem] border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 shadow-sm">{children}</div>;
}

export function MobileCardState({ state, message }: { state: "loading" | "error" | "empty"; message: string }) {
  const style = state === "error" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-[var(--border)] bg-[var(--card)] text-slate-500";
  return <div className={`col-span-full flex items-center justify-center gap-2 rounded-[1rem] border px-4 py-10 text-center text-xs font-semibold ${style}`} role="status">{state === "loading" && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}{message}</div>;
}

export function MobileCard({
  title,
  subtitle,
  initials,
  badge,
  fields,
  href,
  actions,
  actionLabel = "View full details",
  accent = true,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  initials?: string;
  badge?: ReactNode;
  fields: MobileCardField[];
  href?: string;
  actions?: ReactNode;
  actionLabel?: string;
  accent?: boolean;
}) {
  const heading = (
    <>
      {initials && <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.85rem] bg-gradient-to-br from-sky-500 to-blue-600 text-[12px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(37,99,235,.8)]">{initials}</span>}
      <span className="min-w-0">
        <span className="block text-[15px] font-bold leading-tight tracking-[-0.02em] text-slate-950 [overflow-wrap:anywhere]">{title}</span>
        {subtitle && <span className="mt-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 [overflow-wrap:anywhere]">{subtitle}</span>}
      </span>
    </>
  );
  return (
    <article className="relative overflow-hidden rounded-[1.15rem] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]">
      {accent && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-400 via-blue-500 to-sky-400" />}
      <div className="flex items-start gap-3 px-4 pb-3 pt-4">
        {href ? <Link href={href} className="flex min-w-0 flex-1 items-center gap-3" aria-label={`Open details for ${String(title)}`}>{heading}</Link> : <div className="flex min-w-0 flex-1 items-center gap-3">{heading}</div>}
        {badge}
      </div>
      {fields.length > 0 && <dl className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-slate-100 px-4 py-3.5">{fields.map((field) => (
        <div key={field.label} className="min-w-0">
          <dt className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">{field.label}</dt>
          <dd className={`mt-1 text-[12px] font-semibold leading-snug text-slate-800 ${field.breakAll ? "break-all [overflow-wrap:anywhere]" : "break-words [overflow-wrap:anywhere]"}`}>{field.value}</dd>
        </div>
      ))}</dl>}
      {(href || actions) && <div className="flex min-h-12 items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
        {href ? (
          <>
            <Link href={href} className="flex min-w-0 flex-1 items-center justify-between gap-2 text-[12px] font-bold text-blue-700 transition hover:bg-sky-50 active:bg-sky-100"><span className="whitespace-nowrap">{actionLabel}</span><ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
          </>
        ) : <div className="flex w-full flex-wrap items-center justify-end gap-2">{actions}</div>}
      </div>}
    </article>
  );
}
