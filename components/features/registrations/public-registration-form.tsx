"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, CalendarDays, CheckCircle2, IdCard, LoaderCircle, Lock, MapPin, Phone, PhoneCall, RotateCcw, ShieldCheck, Sparkles, Tag, User, Users } from "lucide-react";
import { EVENT_AGE_GROUPS, EVENT_CATEGORIES, EVENT_GENDERS, EVENT_GROUPS, EVENT_ROLE_STATUSES, eventRegistrationSchema, requiresEventContact } from "@/lib/event-registration";

type FormState = { fullName: string; contact: string; gender: string; group: string; ageGroup: string; roleStatus: string; category: string };
type CreatedRegistration = { registrationCode: string; fullNameRaw: string };
type GateState = "loading" | "open" | "closed" | "error";

const emptyForm: FormState = { fullName: "", contact: "", gender: "", group: "", ageGroup: "", roleStatus: "", category: "" };

function FieldLabel({ icon: Icon, label, required = true }: { icon: typeof User; label: string; required?: boolean }) {
  return <span className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500"><span className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-50 text-sky-600"><Icon className="h-3 w-3" /></span>{label}{required && <span className="text-red-500" aria-hidden="true">*</span>}</span>;
}

function Choice({ label, value, onChange, options, placeholder, icon: Icon }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[]; placeholder: string; icon: typeof User }) {
  return <label className="group/field block"><FieldLabel icon={Icon} label={label} /><select value={value} onChange={(event) => onChange(event.target.value)} required className="premium-input h-12 w-full px-4 text-sm font-medium shadow-sm transition group-focus-within/field:border-sky-300"><option value="">{placeholder}</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}

export function PublicRegistrationForm() {
  const [gate, setGate] = useState<GateState>("loading");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [website, setWebsite] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedRegistration | null>(null);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    startedAtRef.current = Date.now();
    let active = true;
    fetch("/api/public/event-registration", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: { enabled?: boolean }) => { if (active) setGate(body?.enabled === false ? "closed" : "open"); })
      .catch(() => { if (active) setGate("error"); });
    return () => { active = false; };
  }, []);

  const contactRequired = requiresEventContact(form.ageGroup);
  const requiredFieldCount = contactRequired ? 7 : 6;
  const completedFields = useMemo(() => [form.fullName, form.gender, form.group, form.ageGroup, form.roleStatus, form.category, ...(contactRequired ? [form.contact] : [])].filter(Boolean).length, [form, contactRequired]);
  const progressPercent = Math.round((completedFields / requiredFieldCount) * 100);

  function setField(key: keyof FormState, value: string) { setForm((current) => ({ ...current, [key]: value })); setError(null); }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = eventRegistrationSchema.safeParse({ ...form, attendeeOnSite: false });
    if (!parsed.success) { const message = parsed.error.issues[0]?.message ?? "Complete every field."; setError(message); return; }

    setSaving(true);
    try {
      const response = await fetch("/api/public/event-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, website, formStartedAt: startedAtRef.current || Date.now() }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 403) setGate("closed");
        throw new Error(typeof body.error === "string" ? body.error : "Could not complete registration. Please try again or contact the registration desk.");
      }
      setCreated({ registrationCode: String(body.registrationCode ?? ""), fullNameRaw: String(body.fullNameRaw ?? form.fullName) });
      setForm(emptyForm);
      setWebsite("");
      startedAtRef.current = Date.now();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not complete registration. Please try again or contact the registration desk.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#f4f7fc] text-slate-950">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(37,99,235,0.12),transparent_34rem),radial-gradient(circle_at_100%_18%,rgba(14,165,233,0.1),transparent_30rem)]" />

      <header className="relative mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-4 pb-2 pt-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-[0_10px_24px_-14px_rgba(15,31,51,.5)] ring-1 ring-[var(--border)]">
            <img src="/deeper-life-bible-church-logo.jpg" alt="Deeper Life Bible Church logo" width={40} height={40} className="h-full w-full object-contain" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold leading-tight text-slate-950">Deeper Life Bible Church</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">December 2026 Retreat</p>
          </div>
        </div>
        <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-700 sm:inline-flex"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />Secure self-registration</span>
      </header>

      <main className="relative mx-auto w-full max-w-2xl space-y-4 px-4 pb-10 pt-2 sm:px-6">
        <section className="relative overflow-hidden rounded-[1.5rem] border border-[var(--border)] bg-gradient-to-br from-[#0b1f3a] via-[#123a70] to-[#1d4ed8] p-5 text-white shadow-[0_28px_70px_-40px_rgba(11,31,58,.8)] sm:p-7">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,.45)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.45)_1px,transparent_1px)] [background-size:38px_38px] [mask-image:linear-gradient(to_bottom_right,black,transparent_75%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-sky-400/25 blur-3xl" />
          <div className="relative">
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-sky-200"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" />Self registration</p>
            <h1 className="mt-2 text-[1.85rem] font-semibold leading-[1.05] tracking-[-0.04em] [overflow-wrap:anywhere] sm:text-[2.4rem]">Register for the Retreat</h1>
            <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-sky-100/80">No login needed. Fill in your details below and receive your registration ID instantly.</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-sky-100/75">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />Takes under a minute</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" />Details go straight to the registration desk</span>
            </div>
          </div>
        </section>

        {gate === "loading" && (
          <section className="premium-card flex items-center justify-center gap-2 p-10 text-sm font-semibold text-slate-500" role="status">
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />Checking registration status…
          </section>
        )}

        {gate === "closed" && (
          <section className="premium-card relative overflow-hidden p-6 text-center sm:p-8" role="status">
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-amber-400 via-orange-500 to-amber-400" />
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[1.1rem] bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-[0_16px_30px_-14px_rgba(217,119,6,.7)]" aria-hidden="true"><Lock className="h-6 w-6" /></span>
            <h2 className="mt-4 text-xl font-black tracking-[-0.03em] text-slate-950">Self-registration is currently closed</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">Please contact the registration desk for assistance with your registration.</p>
          </section>
        )}

        {gate === "error" && (
          <section className="premium-card p-6 text-center sm:p-8" role="alert">
            <h2 className="text-lg font-bold text-slate-950">Could not check registration status</h2>
            <p className="mt-2 text-sm text-slate-500">Please check your internet connection and reload this page.</p>
            <button type="button" onClick={() => window.location.reload()} className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 px-5 text-sm font-bold text-white shadow-sm transition hover:brightness-105"><RotateCcw className="h-4 w-4" aria-hidden="true" />Reload page</button>
          </section>
        )}

        {gate === "open" && created && (
          <section className="premium-card relative overflow-hidden p-6 sm:p-8" role="status">
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-400 via-teal-500 to-sky-400" />
            <div className="flex flex-col items-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-[1.25rem] bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_18px_36px_-16px_rgba(13,148,136,.75)]" aria-hidden="true"><CheckCircle2 className="h-8 w-8" /></span>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">Registration successful</p>
              <h2 className="mt-1.5 text-2xl font-black tracking-[-0.03em] text-slate-950 [overflow-wrap:anywhere]">{created.fullNameRaw}</h2>
              <p className="mt-2 text-sm text-slate-500">You are registered for the December 2026 Retreat.</p>
              <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/70 px-5 py-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-sky-600">Registration ID</p>
                <p className="mt-1 font-mono text-lg font-bold tracking-[-0.02em] text-slate-950">{created.registrationCode}</p>
              </div>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-500">Please keep this registration ID and show it at the verification desk when you arrive.</p>
              <button type="button" onClick={() => { setCreated(null); setForm(emptyForm); setError(null); startedAtRef.current = Date.now(); }} className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-sky-300 hover:bg-sky-50"><Users className="h-4 w-4" aria-hidden="true" />Register another attendee</button>
            </div>
          </section>
        )}

        {gate === "open" && !created && (
          <form onSubmit={submit} noValidate className="relative overflow-hidden rounded-[1.5rem] border border-[var(--border)] bg-gradient-to-b from-white to-[#f8fbff] p-5 shadow-[0_26px_65px_-42px_rgba(15,31,51,.55)] ring-1 ring-white/70 sm:p-7">
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" />
            <div className="relative mb-5 flex items-start gap-3">
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_14px_30px_-14px_rgba(37,99,235,.55)]" aria-hidden="true"><BadgeCheck className="h-5 w-5" /></span>
              <div className="min-w-0">
                <h2 className="text-lg font-black tracking-[-0.03em] text-slate-950">Attendee details</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">Complete all required fields. Contact number is optional for children below 12 years.</p>
              </div>
            </div>

            <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] top-auto h-px w-px overflow-hidden opacity-0">
              <label>Website<input name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} /></label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="group/field block sm:col-span-2">
                <FieldLabel icon={User} label="Full Name" />
                <input value={form.fullName} onChange={(event) => setField("fullName", event.target.value)} required maxLength={255} autoComplete="name" placeholder="Attendee’s full name" className="premium-input h-12 w-full px-4 text-sm shadow-sm transition group-focus-within/field:border-sky-300" />
              </label>
              <label className="group/field block">
                <FieldLabel icon={PhoneCall} label="Contact Number" required={contactRequired} />
                <span className="relative block">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input type="tel" value={form.contact} onChange={(event) => setField("contact", event.target.value)} required={contactRequired} maxLength={64} autoComplete="tel" placeholder={contactRequired ? "Contact number" : "Optional for children below 12"} aria-describedby={contactRequired ? undefined : "public-contact-optional-note"} className="premium-input h-12 w-full pl-10 pr-4 text-sm shadow-sm transition group-focus-within/field:border-sky-300" />
                </span>
                {!contactRequired && <span id="public-contact-optional-note" className="mt-1.5 block text-[11px] leading-4 text-slate-500">Not required for children below 12 years — add a parent or guardian number if available.</span>}
              </label>
              <label className="group/field block">
                <FieldLabel icon={Users} label="Gender" />
                <select value={form.gender} onChange={(event) => setField("gender", event.target.value)} required className="premium-input h-12 w-full px-4 text-sm font-medium shadow-sm transition group-focus-within/field:border-sky-300"><option value="">Select gender</option>{EVENT_GENDERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              </label>
              <Choice label="Group" value={form.group} onChange={(value) => setField("group", value)} options={EVENT_GROUPS} placeholder="Select group" icon={MapPin} />
              <Choice label="Age Group" value={form.ageGroup} onChange={(value) => setField("ageGroup", value)} options={EVENT_AGE_GROUPS} placeholder="Select age group" icon={CalendarDays} />
              <Choice label="Role status" value={form.roleStatus} onChange={(value) => setField("roleStatus", value)} options={EVENT_ROLE_STATUSES} placeholder="Select role status" icon={IdCard} />
              <Choice label="Category" value={form.category} onChange={(value) => setField("category", value)} options={EVENT_CATEGORIES} placeholder="Select category" icon={Tag} />
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-3 text-[11px]"><span className="font-semibold text-slate-500">Form progress</span><strong className="font-bold text-slate-700" aria-live="polite">{completedFields}/{requiredFieldCount} · {progressPercent}%</strong></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 shadow-inner" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Form completion"><div className={`h-full rounded-full transition-[width] duration-500 ${completedFields === requiredFieldCount ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gradient-to-r from-sky-400 to-blue-600"}`} style={{ width: `${progressPercent}%` }} /></div>
            </div>

            {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

            <div className="mt-6 border-t border-slate-100 pt-5">
              <button type="submit" disabled={saving} className="relative inline-flex min-h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-[0_18px_38px_-16px_rgba(37,99,235,.6)] transition hover:brightness-105 active:translate-y-px disabled:opacity-60">
                <span className="pointer-events-none absolute inset-x-3 top-1 h-px rounded-full bg-white/50" aria-hidden="true" />
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}Register for the Retreat
              </button>
              <p className="mt-3 text-center text-[11px] leading-5 text-slate-400">After registering, keep your registration ID and show it at the verification desk.</p>
            </div>
          </form>
        )}

        <footer className="px-1 pt-1 text-center text-[10px] leading-relaxed text-slate-400">
          <p>Deeper Life Bible Church · December 2026 Retreat</p>
          <p className="mt-0.5">Need help? Please contact the registration desk.</p>
        </footer>
      </main>
    </div>
  );
}
