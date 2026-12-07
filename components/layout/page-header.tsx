import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden rounded-[1.4rem] border border-slate-200/60 bg-white/95 px-5 py-5 text-slate-950 shadow-[0_4px_24px_-8px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] backdrop-blur-sm sm:px-6 sm:py-5">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-sky-50/60 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-100/50 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/4 h-48 w-48 rounded-full bg-sky-100/40 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(14,165,233,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(14,165,233,0.15)_1px,transparent_1px)] [background-size:36px_36px] [mask-image:linear-gradient(to_right,transparent,black_60%,transparent)]" />
      <span aria-hidden="true" className="absolute inset-y-4 left-0 w-[2px] rounded-r-full bg-gradient-to-b from-sky-400 to-sky-500" />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-3xl">
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-sky-600">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_10px_rgba(14,165,233,0.7)]" />
            {eyebrow}
          </p>
          <h1 className="mt-2 break-words text-[1.7rem] font-semibold leading-[1.1] tracking-[-0.04em] text-slate-950 [overflow-wrap:anywhere] sm:text-[2.1rem]">
            {title}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[13px] leading-relaxed text-slate-500">{description}</p>
          {meta ? <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-400">{meta}</div> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}