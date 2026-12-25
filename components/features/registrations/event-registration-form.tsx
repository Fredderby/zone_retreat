"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CalendarDays, CheckCircle2, ClipboardCheck, IdCard, LoaderCircle, Lock, MapPin, Phone, PhoneCall, QrCode, RotateCcw, Sparkles, Tag, User, Users, VenetianMask } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { EVENT_AGE_GROUPS, EVENT_CATEGORIES, EVENT_GENDERS, EVENT_GROUPS, EVENT_ROLE_STATUSES, eventRegistrationSchema, requiresEventContact, type EventRegistrationInput } from "@/lib/event-registration";
import { invalidateFor } from "@/lib/query/keys";
import { SelfRegistrationShare } from "./self-registration-share";

type FormState = { fullName: string; contact: string; gender: string; group: string; ageGroup: string; roleStatus: string; category: string };
type CreatedRegistration = { id: string; registrationCode: string; fullNameRaw: string; verificationStatus?: string; verificationLocked?: boolean };

const emptyForm: FormState = { fullName: "", contact: "", gender: "", group: "", ageGroup: "", roleStatus: "", category: "" };

function FieldLabel({ icon: Icon, label, required = true }: { icon: typeof User; label: string; required?: boolean }) {
  return <span className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500"><span className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-50 text-sky-600"><Icon className="h-3 w-3" /></span>{label}{required && <span className="text-red-500" aria-hidden="true">*</span>}</span>;
}

function Choice({ label, value, onChange, options, placeholder, icon: Icon }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[]; placeholder: string; icon: typeof User }) {
  return <label className="group/field block"><FieldLabel icon={Icon} label={label} /><select value={value} onChange={(event) => onChange(event.target.value)} required className="premium-input h-12 w-full px-4 text-sm font-medium shadow-sm transition group-focus-within/field:border-sky-300"><option value="">{placeholder}</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}

export function AttendeeOnSiteToggle({ checked, onChange, locked = false, canToggle = true, busy = false }: { checked: boolean; onChange: (checked: boolean) => void; locked?: boolean; canToggle?: boolean; busy?: boolean }) {
  const effectiveChecked = locked ? false : checked;
  const disabled = locked || !canToggle || busy;
  const description = locked
    ? "Verification locked by Super Admin — registrations stay pending"
    : !canToggle
      ? effectiveChecked
        ? "On-site registration is enabled by the Super Admin — in-person attendance is verified immediately"
        : "On-site registration is off — controlled by the Super Admin"
      : effectiveChecked
        ? "Verify in-person attendance immediately"
        : "Register normally; verification remains pending";
  return <section aria-labelledby="attendee-on-site-title" className={`mb-5 overflow-hidden rounded-2xl border p-4 shadow-[0_16px_40px_-28px_rgba(15,31,51,.45)] transition-all duration-300 ${effectiveChecked ? "border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-sky-50" : "border-red-200/80 bg-gradient-to-r from-red-50/70 via-white to-sky-50/70"} sm:flex sm:items-center sm:justify-between sm:gap-5`}>
    <div className="flex min-w-0 items-center gap-3">
      <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.1rem] text-white shadow-lg transition-all duration-300 ${effectiveChecked ? "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/35" : "bg-gradient-to-br from-red-500 to-rose-600 shadow-red-500/35"}`} aria-hidden="true">{locked ? <Lock className="h-5 w-5" /> : <BadgeCheck className="h-5 w-5" />}<span className="pointer-events-none absolute inset-x-2 top-1.5 h-px rounded-full bg-white/70" /></span>
      <div className="min-w-0">
        <p id="attendee-on-site-title" className="text-sm font-bold text-slate-950">Attendee on-site</p>
        <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>
      </div>
    </div>
    <button type="button" role="switch" aria-checked={effectiveChecked} aria-disabled={disabled || undefined} aria-label="Attendee on-site" disabled={disabled} title={locked ? "Verification is locked by the Super Admin" : !canToggle ? "Controlled by the Super Admin" : busy ? "Updating on-site registration…" : undefined} onClick={() => onChange(!checked)} className={`mt-3 inline-flex min-h-12 w-full shrink-0 items-center justify-between gap-3 rounded-xl border bg-white px-3 py-2 text-xs font-bold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-100 sm:mt-0 sm:w-auto ${locked ? "cursor-not-allowed border-red-200 text-slate-500 opacity-80" : !canToggle ? `cursor-not-allowed ${effectiveChecked ? "border-emerald-200" : "border-red-200"} text-slate-700 opacity-90` : busy ? "cursor-wait opacity-70" : "hover:border-sky-300 hover:bg-sky-50/50"} ${effectiveChecked ? "border-emerald-200 text-slate-700" : "border-red-200 text-slate-700"}`}>
      {busy && !locked ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <span className={`h-3 w-3 rounded-full transition ${effectiveChecked ? "bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.14)]" : "bg-red-500 shadow-[0_0_0_4px_rgba(239,68,68,.14)]"}`} aria-hidden="true" />}
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${effectiveChecked ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gradient-to-r from-red-400 to-red-500"}`} aria-hidden="true"><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-md transition-transform ${effectiveChecked ? "translate-x-5" : "translate-x-1"}`} /></span>
      <span className={locked ? "inline-flex items-center gap-1 text-red-600" : effectiveChecked ? "text-emerald-700" : "text-red-600"}>{locked && <Lock className="h-3.5 w-3.5" />}{locked ? "Locked" : effectiveChecked ? "On" : "Off"}</span>
    </button>
  </section>;
}

export function EventRegistrationForm() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<CreatedRegistration | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [onsiteBusy, setOnsiteBusy] = useState(false);
  const lockQuery = useQuery({
    queryKey: ["verification-lock"],
    queryFn: async () => { const r = await fetch("/api/verification-lock"); if (!r.ok) throw new Error("Could not load verification lock"); return r.json() as Promise<{ locked: boolean }>; },
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const onsiteQuery = useQuery({
    queryKey: ["onsite-registration"],
    queryFn: async () => { const r = await fetch("/api/onsite-registration"); if (!r.ok) throw new Error("Could not load on-site registration status"); return r.json() as Promise<{ enabled: boolean; canManage?: boolean }>; },
    refetchInterval: 4000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const verificationLocked = Boolean(lockQuery.data?.locked);
  const onsiteEnabled = Boolean(onsiteQuery.data?.enabled);
  const canManageOnSite = Boolean(onsiteQuery.data?.canManage);
  const effectiveAttendeeOnSite = onsiteEnabled && !verificationLocked;

  async function toggleOnsite(next: boolean) {
    setOnsiteBusy(true);
    try {
      const response = await fetch("/api/onsite-registration", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: next }) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not update on-site registration.");
      queryClient.setQueryData(["onsite-registration"], body);
      toast.success(next ? "On-site registration turned on for all accounts." : "On-site registration turned off for all accounts.");
    } catch (toggleError) {
      toast.error(toggleError instanceof Error ? toggleError.message : "Could not update on-site registration.");
    } finally {
      setOnsiteBusy(false);
    }
  }

  const contactRequired = requiresEventContact(form.ageGroup);
  const requiredFieldCount = contactRequired ? 7 : 6;
  const completedFields = useMemo(() => [form.fullName, form.gender, form.group, form.ageGroup, form.roleStatus, form.category, ...(contactRequired ? [form.contact] : [])].filter(Boolean).length, [form, contactRequired]);
  const progressPercent = Math.round((completedFields / requiredFieldCount) * 100);

  function setField(key: keyof FormState, value: string) { setForm((current) => ({ ...current, [key]: value })); setError(null); }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = eventRegistrationSchema.safeParse({ ...form, attendeeOnSite: effectiveAttendeeOnSite });
    if (!parsed.success) { const message = parsed.error.issues[0]?.message ?? "Complete every field."; setError(message); toast.error(message); return; }

    setSaving(true);
    try {
      const response = await fetch("/api/event-registration", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data satisfies EventRegistrationInput) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not create registration.");
      const registration = body as CreatedRegistration;
      setCreated(registration); setForm(emptyForm); await invalidateFor("edit", queryClient);
    } catch (submitError) { const message = submitError instanceof Error ? submitError.message : "Could not create registration."; setError(message); toast.error(message); }
    finally { setSaving(false); }
  }

  const pageHeader = <PageHeader eyebrow="Event point" title="Quick registration" description="Capture only what's needed at the event. Simple fields, one-tap verification, clean check-in output." actions={<button type="button" onClick={() => setShareOpen(true)} className="header-action-primary"><QrCode className="h-4 w-4" aria-hidden="true" />Share / QR</button>} meta={<><span>Attendee registration</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Register in advance or on-site</span></>} />;

  return <div className="mx-auto max-w-5xl space-y-5 px-1 py-2">
    {pageHeader}
    <form onSubmit={submit} noValidate className="group relative overflow-hidden rounded-[1.75rem] border border-[#dbe7f4] bg-gradient-to-b from-white to-[#f8fbff] p-5 shadow-[0_28px_70px_-42px_rgba(15,31,51,.5)] ring-1 ring-white/70 sm:p-7">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-44 w-44 rounded-full bg-gradient-to-br from-sky-400/20 to-emerald-300/10 blur-3xl" aria-hidden="true" />

      <div className="relative mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.25rem] bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_16px_34px_-14px_rgba(37,99,235,.55)]" aria-hidden="true"><ClipboardCheck className="h-6 w-6" /><span className="pointer-events-none absolute inset-x-2.5 top-2 h-px rounded-full bg-white/70" /></span>
          <div><h2 className="text-xl font-black tracking-[-0.03em] text-slate-950">Attendee details</h2><p className="mt-1 text-xs leading-5 text-slate-500">Complete all required fields. No pre-registration information is required.</p></div>
        </div>
        <span className="inline-flex w-max items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-bold text-sky-700 shadow-sm"><Sparkles className="h-3.5 w-3.5" />Premium event entry</span>
      </div>

      <AttendeeOnSiteToggle checked={onsiteEnabled} onChange={(next) => void toggleOnsite(next)} locked={verificationLocked} canToggle={canManageOnSite} busy={onsiteBusy || onsiteQuery.isLoading} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="group/field block sm:col-span-2"><FieldLabel icon={User} label="Full Name" /><input value={form.fullName} onChange={(event) => setField("fullName", event.target.value)} required maxLength={255} autoComplete="name" placeholder="Attendee’s full name" className="premium-input h-12 w-full whitespace-nowrap px-4 text-sm shadow-sm transition group-focus-within/field:border-sky-300" /></label>
        <label className="group/field block"><FieldLabel icon={PhoneCall} label="Contact Number" required={contactRequired} /><span className="relative block"><Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input type="tel" value={form.contact} onChange={(event) => setField("contact", event.target.value)} required={contactRequired} maxLength={64} autoComplete="tel" placeholder={contactRequired ? "Contact number" : "Optional for children below 12"} aria-describedby={contactRequired ? undefined : "contact-optional-note"} className="premium-input h-12 w-full pl-10 pr-4 text-sm shadow-sm transition group-focus-within/field:border-sky-300" /></span>{!contactRequired && <span id="contact-optional-note" className="mt-1.5 block text-[11px] leading-4 text-slate-500">Not required for children below 12 years — add a parent or guardian number if available.</span>}</label>
        <label className="group/field block"><FieldLabel icon={Users} label="Gender" /><select value={form.gender} onChange={(event) => setField("gender", event.target.value)} required className="premium-input h-12 w-full px-4 text-sm font-medium shadow-sm transition group-focus-within/field:border-sky-300"><option value="">Select gender</option>{EVENT_GENDERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <Choice label="Group" value={form.group} onChange={(value) => setField("group", value)} options={EVENT_GROUPS} placeholder="Select group" icon={MapPin} />
        <Choice label="Age Group" value={form.ageGroup} onChange={(value) => setField("ageGroup", value)} options={EVENT_AGE_GROUPS} placeholder="Select age group" icon={CalendarDays} />
        <Choice label="Role status" value={form.roleStatus} onChange={(value) => setField("roleStatus", value)} options={EVENT_ROLE_STATUSES} placeholder="Select role status" icon={IdCard} />
        <Choice label="Category" value={form.category} onChange={(value) => setField("category", value)} options={EVENT_CATEGORIES} placeholder="Select category" icon={Tag} />
      </div>

      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between gap-3 text-[11px]"><span className="font-semibold text-slate-500">Form progress</span><strong className="font-bold text-slate-700" aria-live="polite">{completedFields}/{requiredFieldCount} · {progressPercent}%</strong></div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 shadow-inner" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Form completion"><div className={`h-full rounded-full transition-[width] duration-500 ${completedFields === requiredFieldCount ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gradient-to-r from-sky-400 to-blue-600"}`} style={{ width: `${progressPercent}%` }} /></div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs leading-5 text-slate-500">Required fields: Full Name{contactRequired ? ", Contact Number" : ""}, Gender, Group, Age Group, Role status, Category.{!contactRequired ? " Contact Number is optional for children below 12 years." : ""}</p><div className="grid gap-2 sm:flex sm:justify-end"><button type="button" onClick={() => { setForm(emptyForm); setError(null); }} disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"><RotateCcw className="h-4 w-4" />Clear</button><button type="submit" disabled={saving} className="relative inline-flex min-h-12 items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-500 px-6 py-2.5 text-sm font-bold text-white shadow-[0_18px_38px_-16px_rgba(37,99,235,.6)] transition hover:brightness-105 active:translate-y-px disabled:opacity-60"><span className="pointer-events-none absolute inset-x-3 top-1 h-px rounded-full bg-white/50" aria-hidden="true" />{saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Register attendee</button></div></div>
    </form>

    {created && <div className="relative overflow-hidden rounded-[1.45rem] border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-sky-50 p-4 shadow-[0_18px_45px_-30px_rgba(15,31,51,.35)]"><div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400 to-transparent" aria-hidden="true" /><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30"><CheckCircle2 className="h-5 w-5" /></span><div><p className="text-sm font-bold text-green-950">{created.verificationStatus === "VERIFIED" ? "Registration created & verified" : created.verificationLocked ? "Registration created — verification locked" : "Registration created successfully"}</p><p className="mt-0.5 text-xs text-green-700">{created.fullNameRaw} · Registration ID <span className="font-mono">{created.registrationCode}</span></p></div></div><Link href={`/registrations/${created.id}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-300 bg-gradient-to-b from-white to-emerald-50 px-4 py-2 text-xs font-bold text-green-800 shadow-sm transition hover:border-emerald-400 hover:bg-emerald-50">View registration</Link></div></div>}
    <SelfRegistrationShare open={shareOpen} onClose={() => setShareOpen(false)} />
  </div>;
}
