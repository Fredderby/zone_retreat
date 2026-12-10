"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CalendarClock, CheckCircle2, ClipboardCheck, LoaderCircle, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { EVENT_AGE_GROUPS, EVENT_CATEGORIES, EVENT_GENDERS, EVENT_GROUPS, EVENT_ROLE_STATUSES, eventRegistrationSchema, isEventPointRegistrationOpen, type EventRegistrationInput } from "@/lib/event-registration";
import { invalidateFor } from "@/lib/query/keys";

type FormState = { fullName: string; contact: string; gender: string; group: string; ageGroup: string; roleStatus: string; category: string };
type CreatedRegistration = { id: string; registrationCode: string; fullNameRaw: string; verificationStatus?: string };

const emptyForm: FormState = { fullName: "", contact: "", gender: "", group: "", ageGroup: "", roleStatus: "", category: "" };

function Choice({ label, value, onChange, options, placeholder }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[]; placeholder: string }) {
  return <label className="block"><span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} required className="premium-input h-12 w-full px-4 text-sm font-medium"><option value="">{placeholder}</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}

export function AttendeeOnSiteToggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return <section className="mb-5 flex flex-col gap-3 rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-50 via-white to-emerald-50 p-4 shadow-[0_12px_32px_-24px_rgba(37,99,235,.35)] sm:flex-row sm:items-center sm:justify-between">
    <div className="flex min-w-0 items-center gap-3">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-white ${checked ? "border-emerald-200 text-emerald-700" : "border-red-200 text-red-600"}`}><BadgeCheck className="h-5 w-5" /></span>
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-950">Attendee on-site</p>
        <p className="mt-0.5 text-xs leading-5 text-slate-500">{checked ? "Verify in-person attendance immediately" : "Register normally; verification remains pending"}</p>
      </div>
    </div>
    <button type="button" role="switch" aria-checked={checked} aria-label="Attendee on-site" onClick={() => onChange(!checked)} className="inline-flex min-h-12 shrink-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-sky-300 hover:bg-sky-50/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-100">
      <span className={`h-3 w-3 rounded-full transition ${checked ? "bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.14)] shadow-emerald-300" : "bg-red-500 shadow-[0_0_0_4px_rgba(239,68,68,.14)] shadow-red-300"}`} aria-hidden="true" />
      <span className={`relative h-7 w-12 rounded-full transition-colors ${checked ? "bg-emerald-500" : "bg-red-500"}`} aria-hidden="true"><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-md transition-transform ${checked ? "translate-x-5" : "translate-x-1"}`} /></span>
      <span className={checked ? "text-emerald-700" : "text-red-600"}>{checked ? "On" : "Off"}</span>
    </button>
  </section>;
}

export function EventRegistrationForm() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [attendeeOnSite, setAttendeeOnSite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<CreatedRegistration | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [eventPointRegistrationOpen, setEventPointRegistrationOpen] = useState(false);

  useEffect(() => { setEventPointRegistrationOpen(isEventPointRegistrationOpen(new Date())); }, []);
  function setField(key: keyof FormState, value: string) { setForm((current) => ({ ...current, [key]: value })); setError(null); }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!eventPointRegistrationOpen) return;
    setError(null);
    const parsed = eventRegistrationSchema.safeParse({ ...form, attendeeOnSite });
    if (!parsed.success) { const message = parsed.error.issues[0]?.message ?? "Complete every field."; setError(message); toast.error(message); return; }

    setSaving(true);
    try {
      const response = await fetch("/api/event-registration", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data satisfies EventRegistrationInput) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not create registration.");
      const registration = body as CreatedRegistration;
      setCreated(registration); setForm(emptyForm); setAttendeeOnSite(false); await invalidateFor("edit", queryClient);
    } catch (submitError) { const message = submitError instanceof Error ? submitError.message : "Could not create registration."; setError(message); toast.error(message); }
    finally { setSaving(false); }
  }

  const pageHeader = <PageHeader eyebrow="Event point" title="Quick registration" description="Capture only what's needed at the event. Simple fields, one-tap verification, clean check-in output." meta={<><span>Attendee registration</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Opens 20 December 2026</span></>} />;

  return <div className="mx-auto max-w-4xl space-y-5 px-1 py-2">
    {pageHeader}
    {eventPointRegistrationOpen ? <form onSubmit={submit} noValidate className="premium-card relative overflow-hidden p-5 sm:p-7">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" />
      <div className="mb-6 flex items-start justify-between gap-4"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_12px_30px_-14px_rgba(37,99,235,.55)]"><ClipboardCheck className="h-5 w-5" /></span><div><h2 className="text-lg font-bold tracking-[-0.02em] text-slate-950">Attendee details</h2><p className="mt-1 text-xs leading-5 text-slate-500">Complete all seven fields. No pre-registration information is required.</p></div></div><Sparkles className="hidden h-5 w-5 text-sky-500 sm:block" /></div>
      <AttendeeOnSiteToggle checked={attendeeOnSite} onChange={setAttendeeOnSite} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2"><span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">Full Name</span><input value={form.fullName} onChange={(event) => setField("fullName", event.target.value)} required maxLength={255} autoComplete="name" placeholder="Attendee’s full name" className="premium-input h-12 w-full whitespace-nowrap px-4 text-sm" /></label>
        <label className="block"><span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">Contact Number</span><input type="tel" value={form.contact} onChange={(event) => setField("contact", event.target.value)} required maxLength={64} autoComplete="tel" placeholder="Contact number" className="premium-input h-12 w-full px-4 text-sm" /></label>
        <label className="block"><span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">Gender</span><select value={form.gender} onChange={(event) => setField("gender", event.target.value)} required className="premium-input h-12 w-full px-4 text-sm font-medium"><option value="">Select gender</option>{EVENT_GENDERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <Choice label="Group" value={form.group} onChange={(value) => setField("group", value)} options={EVENT_GROUPS} placeholder="Select group" />
        <Choice label="Age Group" value={form.ageGroup} onChange={(value) => setField("ageGroup", value)} options={EVENT_AGE_GROUPS} placeholder="Select age group" />
        <Choice label="Role status" value={form.roleStatus} onChange={(value) => setField("roleStatus", value)} options={EVENT_ROLE_STATUSES} placeholder="Select role status" />
        <Choice label="Category" value={form.category} onChange={(value) => setField("category", value)} options={EVENT_CATEGORIES} placeholder="Select category" />
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs leading-5 text-slate-500">Required fields: Full Name, Contact Number, Gender, Group, Age Group, Role status, Category.</p><div className="flex flex-col gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => { setForm(emptyForm); setAttendeeOnSite(false); setError(null); }} disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"><RotateCcw className="h-4 w-4" />Clear</button><button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-[0_14px_32px_-14px_rgba(37,99,235,.55)] transition hover:brightness-105 disabled:opacity-60">{saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Register attendee</button></div></div>
    </form> : <section className="premium-card relative overflow-hidden p-6 text-center sm:p-8"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600"><CalendarClock className="h-7 w-7" /></div><h2 className="mt-4 text-xl font-bold tracking-[-0.02em] text-slate-950">Event registration opens 20 December 2026</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">Attendee registration will open automatically on 20 December. On event day, use <strong>Attendee on-site</strong> to verify in-person attendees immediately, or leave it off for normal verification.</p></section>}
    {created && <div className="premium-card border-green-200 bg-green-50/50 p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><CheckCircle2 className="h-5 w-5 text-green-700" /><div><p className="text-sm font-bold text-green-950">{created.verificationStatus === "VERIFIED" ? "Registration created & verified" : "Registration created successfully"}</p><p className="mt-0.5 text-xs text-green-700">{created.fullNameRaw} · Registration ID <span className="font-mono">{created.registrationCode}</span></p></div></div><Link href={`/registrations/${created.id}`} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-green-300 bg-white px-4 py-2 text-xs font-semibold text-green-800 hover:bg-green-50">View registration</Link></div></div>}
  </div>;
}
