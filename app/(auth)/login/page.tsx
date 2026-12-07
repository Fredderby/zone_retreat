import { Suspense } from "react";
import { CalendarDays, ChartNoAxesCombined, ShieldCheck, UsersRound } from "lucide-react";
import { LoginForm } from "@/components/features/login-form";

export const metadata = { title: "Sign in — December 2026 Retreat" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-slate-50 lg:grid-cols-[1.15fr_1fr]">
      <section className="relative hidden overflow-hidden bg-[#0b1f3a] px-12 py-16 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full border-[40px] border-white/5" />
        <div className="pointer-events-none absolute bottom-[-12rem] right-[-8rem] h-[30rem] w-[30rem] rounded-full bg-blue-500/10 blur-3xl" />
        <div className="relative z-10">
          <div className="mb-16 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
              <CalendarDays className="h-6 w-6" />
            </div>
            <span className="text-sm font-semibold uppercase tracking-[0.22em] text-blue-200">
              Registration Portal
            </span>
          </div>
          <h1 className="max-w-xl text-5xl font-semibold leading-[1.1] tracking-tight">
            DECEMBER 2026 RETREAT
          </h1>
          <p className="mt-5 max-w-lg text-xl font-medium text-blue-100">
            Registration &amp; Management Portal
          </p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-blue-200/80">
            A secure workspace for registration, verification, catering and welfare teams to keep
            every participant accurately accounted for.
          </p>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-8">
          {[
            { icon: UsersRound, label: "Registration" },
            { icon: ShieldCheck, label: "Verification" },
            { icon: ChartNoAxesCombined, label: "Analytics" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2 text-sm text-blue-100">
              <Icon className="h-4 w-4 text-blue-300" />
              {label}
            </div>
          ))}
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[430px] rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
          <div className="mb-8 lg:hidden">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b1f3a] text-white">
              <CalendarDays className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              December 2026 Retreat
            </p>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h2>
          <p className="mt-1.5 text-sm text-slate-500">Sign in to continue to the portal.</p>
          <Suspense fallback={<div className="mt-8 h-72 animate-pulse rounded-lg bg-slate-100" />}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
