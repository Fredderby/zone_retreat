"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, BookUser, CalendarDays, CheckCircle2, ClipboardList, Droplets, Flame, Hash, HeartHandshake, LoaderCircle, MessageSquare, Pencil, Search, Sparkles, Trash2, User, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { BaptismForm } from "./baptism-form";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState } from "@/components/features/common/mobile-cards";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { HEADCOUNT_CATEGORIES, HEADCOUNT_MESSAGES, headcountMessageById, type HeadcountCategory } from "@/lib/headcount-data";
import { headcountEntrySchema } from "@/lib/headcount";
import { queryKeys } from "@/lib/query/keys";

type Entry = {
  id: string; category: HeadcountCategory; date: string; session: string; message: string; dayLabel: string; messageNumber: string;
  maleCount: number; femaleCount: number; altarCallMale: number; altarCallFemale: number; visitorMale: number; visitorFemale: number; strikingTestimony: string | null;
};
type Totals = { male: number; female: number; altarMale: number; altarFemale: number; visitorMale: number; visitorFemale: number; entries: number };
type Peak = { total: number; male: number; female: number; date: string; session: string; message: string; dayLabel: string; messageNumber: string };
type Peaks = Record<HeadcountCategory, Peak | null>;

const EMPTY_PEAKS: Peaks = { ADULT: null, YOUTH: null, CHILDREN: null, CAMPUS: null };
const CATEGORY_ICONS: Record<HeadcountCategory, typeof User> = { ADULT: Users, YOUTH: User, CHILDREN: HeartHandshake, CAMPUS: BookUser };

const emptyCounts = { male: "", female: "", altarMale: "", altarFemale: "", visitorMale: "", visitorFemale: "" };

function FieldLabel({ icon: Icon, label }: { icon: typeof User; label: string }) {
  return <span className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500"><span className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-50 text-sky-600"><Icon className="h-3 w-3" /></span>{label}<span className="text-red-500" aria-hidden="true">*</span></span>;
}

function dayInitials(dayLabel: string): string {
  const match = dayLabel.match(/\d+/);
  return match ? `D${match[0]}` : dayLabel.slice(0, 2).toUpperCase() || "H";
}

export function HeadcountCards({
  rows,
  singular,
  canWrite,
  loading = false,
  error = false,
  onEdit,
  onDelete,
}: {
  rows: Entry[];
  singular: string;
  canWrite: boolean;
  loading?: boolean;
  error?: boolean;
  onEdit: (row: Entry) => void;
  onDelete: (row: Entry) => void;
}) {
  return (
    <MobileCardList label={`${singular} headcount entries as cards`}>
      {loading ? (
        <MobileCardState state="loading" message="Loading headcount…" />
      ) : error ? (
        <MobileCardState state="error" message="Headcount could not be loaded." />
      ) : !rows.length ? (
        <MobileCardState state="empty" message={`No ${singular} Headcount entries yet. Record the first message above.`} />
      ) : rows.map((row) => {
        const total = row.maleCount + row.femaleCount;
        const altarTotal = row.altarCallMale + row.altarCallFemale;
        const visitorTotal = (row.visitorMale ?? 0) + (row.visitorFemale ?? 0);
        return (
          <MobileCard
            key={row.id}
            title={row.message}
            subtitle={`${row.session} · ${row.messageNumber}`}
            initials={dayInitials(row.dayLabel)}
            badge={<MobileBadge tone="blue">{row.dayLabel}</MobileBadge>}
            fields={[
              { label: `${singular} M`, value: row.maleCount.toLocaleString() },
              { label: `${singular} F`, value: row.femaleCount.toLocaleString() },
              { label: "Total", value: <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold tabular-nums text-white">{total.toLocaleString()}</span> },
              { label: "Altar M", value: row.altarCallMale.toLocaleString() },
              { label: "Altar F", value: row.altarCallFemale.toLocaleString() },
              { label: "Altar total", value: <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-amber-700">{altarTotal.toLocaleString()}</span> },
              { label: "Visitors M", value: (row.visitorMale ?? 0).toLocaleString() },
              { label: "Visitors F", value: (row.visitorFemale ?? 0).toLocaleString() },
              { label: "Visitors total", value: <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-sky-700">{visitorTotal.toLocaleString()}</span> },
              { label: "Striking testimony", value: row.strikingTestimony ? <span className="inline-flex items-start gap-1.5"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" aria-hidden="true" />{row.strikingTestimony}</span> : <span className="text-slate-400">—</span>, breakAll: true },
            ]}
            actions={canWrite ? (
              <>
                <button type="button" onClick={() => onEdit(row)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-bold text-sky-700 shadow-sm transition hover:bg-sky-50">
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />Edit
                </button>
                <button type="button" onClick={() => onDelete(row)} aria-label={`Delete ${row.message}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 shadow-sm transition hover:bg-red-50">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            ) : undefined}
          />
        );
      })}
    </MobileCardList>
  );
}

export function HeadcountClient({ canWrite }: { canWrite: boolean }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"headcount" | "baptism">("headcount");
  const [category, setCategory] = useState<HeadcountCategory>("ADULT");
  const [messageId, setMessageId] = useState("");
  const [counts, setCounts] = useState(emptyCounts);
  const [testimony, setTestimony] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dayFilter, setDayFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const singular = HEADCOUNT_CATEGORIES.find((entry) => entry.key === category)?.singular ?? "Adult";
  const options = HEADCOUNT_MESSAGES[category];
  const selectedOption = messageId ? headcountMessageById(category, messageId) : undefined;

  const queryString = useMemo(() => {
    const params = new URLSearchParams({ category });
    if (search.trim()) params.set("q", search.trim());
    if (dayFilter) params.set("day", dayFilter);
    return params.toString();
  }, [category, search, dayFilter]);

  const query = useQuery({
    queryKey: ["headcount", queryString],
    queryFn: async () => { const response = await fetch(`/api/headcount?${queryString}`); if (!response.ok) throw new Error("Could not load headcount"); return response.json() as Promise<{ rows: Entry[]; totals: Totals; peaks: Peaks }>; },
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    placeholderData: (previousData) => previousData,
  });

  const rows = query.data?.rows ?? [];
  const totals: Totals = query.data?.totals ?? { male: 0, female: 0, altarMale: 0, altarFemale: 0, visitorMale: 0, visitorFemale: 0, entries: 0 };
  const peaks: Peaks = query.data?.peaks ?? EMPTY_PEAKS;
  const attendanceTotal = totals.male + totals.female;
  const altarTotal = totals.altarMale + totals.altarFemale;

  const selectedDay = selectedOption?.dayLabel ?? "";
  const completed = [selectedOption, counts.male, counts.female, counts.altarMale, counts.altarFemale, counts.visitorMale, counts.visitorFemale, testimony].filter(Boolean).length;
  const progressPercent = Math.round((completed / 8) * 100);

  function resetForm() { setMessageId(""); setCounts(emptyCounts); setTestimony(""); setEditingId(null); setError(null); }
  function switchCategory(next: HeadcountCategory) { setTab("headcount"); setCategory(next); resetForm(); }

  function selectMessage(id: string) {
    setMessageId(id); setError(null);
  }

  function startEdit(row: Entry) {
    const option = HEADCOUNT_MESSAGES[row.category].find((candidate) => candidate.session === row.session && candidate.message === row.message && candidate.messageNumber === row.messageNumber && candidate.dayLabel === row.dayLabel);
    setCategory(row.category);
    setMessageId(option?.id ?? "");
    setCounts({ male: String(row.maleCount), female: String(row.femaleCount), altarMale: String(row.altarCallMale), altarFemale: String(row.altarCallFemale), visitorMale: String(row.visitorMale ?? 0), visitorFemale: String(row.visitorFemale ?? 0) });
    setTestimony(row.strikingTestimony ?? "");
    setEditingId(row.id);
    setError(null);
    document.getElementById("headcount-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!selectedOption) { setError("Select a message for this category."); return; }
    const payload = {
      category,
      date: selectedOption.date,
      session: selectedOption.session,
      message: selectedOption.message,
      dayLabel: selectedOption.dayLabel,
      messageNumber: selectedOption.messageNumber,
      maleCount: counts.male === "" ? -1 : Number(counts.male),
      femaleCount: counts.female === "" ? -1 : Number(counts.female),
      altarCallMale: counts.altarMale === "" ? -1 : Number(counts.altarMale),
      altarCallFemale: counts.altarFemale === "" ? -1 : Number(counts.altarFemale),
      visitorMale: counts.visitorMale === "" ? -1 : Number(counts.visitorMale),
      visitorFemale: counts.visitorFemale === "" ? -1 : Number(counts.visitorFemale),
      strikingTestimony: testimony.trim() ? testimony.trim() : null,
    };
    const parsed = headcountEntrySchema.safeParse(payload);
    if (!parsed.success) { const message = parsed.error.issues[0]?.message ?? "Check the headcount fields."; setError(message); toast.error(message); return; }

    setSaving(true);
    try {
      const response = await fetch(editingId ? `/api/headcount/${editingId}` : "/api/headcount", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not save headcount entry.");
      toast.success(editingId ? "Headcount entry updated." : "Headcount entry recorded.");
      resetForm();
      await queryClient.invalidateQueries({ queryKey: ["headcount"] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      await queryClient.invalidateQueries({ queryKey: queryKeys.analytics });
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Could not save headcount entry.";
      setError(message); toast.error(message);
    } finally { setSaving(false); }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/headcount/${deleteTarget.id}`, { method: "DELETE" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not delete headcount entry.");
      toast.success("Headcount entry deleted.");
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ["headcount"] });
    } catch (deleteError) { toast.error(deleteError instanceof Error ? deleteError.message : "Could not delete headcount entry."); }
    finally { setDeleting(false); }
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-1 py-2">
      <PageHeader
        eyebrow="Retreat attendance"
        title="Headcount"
        description={tab === "baptism" ? "Record baptism counts by category with male and female breakdowns for the executive report." : "Record attendance for every message across the retreat — by category, day and session."}
        meta={tab === "baptism" ? <><span>4 categories</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Male &amp; Female breakdown</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Included in report</span></> : <><span>{HEADCOUNT_MESSAGES[category].length} {singular} messages</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>24–28 December 2026</span></>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {HEADCOUNT_CATEGORIES.map((entry) => {
          const peak = peaks[entry.key];
          const Icon = CATEGORY_ICONS[entry.key];
          return <StatCard key={entry.key} title={`Max ${entry.label}`} value={peak?.total ?? 0} icon={Icon} hint={peak ? `${peak.dayLabel} · ${peak.session} · ${peak.male}M / ${peak.female}F` : `No ${entry.label} entries yet`} loading={query.isLoading} />;
        })}
      </div>

      <div role="tablist" aria-label="Headcount category" className="grid grid-cols-2 gap-2 rounded-[1.35rem] border border-[var(--border)] bg-white/70 p-2 shadow-sm backdrop-blur sm:grid-cols-3 lg:grid-cols-5">
        {HEADCOUNT_CATEGORIES.map((entry) => {
          const active = tab === "headcount" && entry.key === category;
          return <button key={entry.key} type="button" role="tab" aria-selected={active} onClick={() => switchCategory(entry.key)} className={`relative min-h-12 overflow-hidden rounded-xl px-3 py-2 text-left transition ${active ? "bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-[0_14px_30px_-14px_rgba(37,99,235,.6)]" : "text-slate-600 hover:bg-sky-50 hover:text-sky-800"}`}>
            <span className="block text-sm font-bold">{entry.label}</span>
            <span className={`block text-[11px] ${active ? "text-sky-100" : "text-slate-400"}`}>{HEADCOUNT_MESSAGES[entry.key].length} messages</span>
          </button>;
        })}
        <button type="button" role="tab" aria-selected={tab === "baptism"} onClick={() => { setTab("baptism"); resetForm(); }} className={`relative min-h-12 overflow-hidden rounded-xl px-3 py-2 text-left transition ${tab === "baptism" ? "bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-[0_14px_30px_-14px_rgba(37,99,235,.6)]" : "text-slate-600 hover:bg-sky-50 hover:text-sky-800"}`}>
          <span className="flex items-center gap-1.5 text-sm font-bold"><Droplets className="h-4 w-4" aria-hidden="true" />Baptism</span>
          <span className={`block text-[11px] ${tab === "baptism" ? "text-sky-100" : "text-slate-400"}`}>4 categories · M / F</span>
        </button>
      </div>

      {tab === "baptism" ? <BaptismForm canWrite={canWrite} /> : (
      <>
      {canWrite ? (
        <form id="headcount-form" onSubmit={submit} noValidate className="relative scroll-mt-6 overflow-hidden rounded-[1.45rem] border border-[#dbe7f4] bg-gradient-to-b from-white to-[#f8fbff] p-5 shadow-[0_28px_70px_-42px_rgba(15,31,51,.5)] ring-1 ring-white/70 sm:p-7">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-44 w-44 rounded-full bg-gradient-to-br from-sky-400/20 to-emerald-300/10 blur-3xl" aria-hidden="true" />
          <div className="relative mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.1rem] bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_16px_34px_-14px_rgba(37,99,235,.55)]" aria-hidden="true"><ClipboardList className="h-6 w-6" /><span className="pointer-events-none absolute inset-x-2.5 top-2 h-px rounded-full bg-white/70" /></span>
              <div><h2 className="text-lg font-black tracking-[-0.02em] text-slate-950">{editingId ? `Edit ${singular} Headcount` : `${singular} Headcount`}</h2><p className="mt-1 text-xs leading-5 text-slate-500">Choose the message — the day is set automatically — then enter the counts for this session.</p></div>
            </div>
            {editingId && <button type="button" onClick={resetForm} className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-slate-50"><X className="h-4 w-4" />Cancel edit</button>}
          </div>

          <div className="relative grid gap-4 sm:grid-cols-2">
            <label className="group/field block sm:col-span-2">
              <FieldLabel icon={MessageSquare} label="Message" />
              <select value={messageId} onChange={(event) => selectMessage(event.target.value)} required className="premium-input h-12 w-full px-4 text-sm font-medium shadow-sm transition group-focus-within/field:border-sky-300">
                <option value="">Select a {singular} message…</option>
                {options.map((option) => <option key={option.id} value={option.id}>{option.dayLabel} · {option.messageNumber} — {option.session}: {option.message}</option>)}
              </select>
              {selectedOption && <span className="mt-2 flex flex-wrap gap-1.5"><span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">{selectedOption.dayLabel}</span><span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700">{selectedOption.messageNumber}</span><span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600">{selectedOption.session}</span></span>}
            </label>

            <div className="group/field block">
              <FieldLabel icon={CalendarDays} label="Day" />
              <div className="premium-input flex h-12 w-full items-center justify-between gap-2 px-4 text-sm font-semibold shadow-sm">
                {selectedDay ? <><span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">{selectedDay}</span><span className="truncate text-[11px] font-medium text-slate-400">Auto from message</span></> : <span className="text-sm font-medium text-slate-400">Select a message to set the day</span>}
              </div>
            </div>

            <label className="group/field block"><FieldLabel icon={User} label={`${singular} Male`} /><input type="number" inputMode="numeric" min={0} step={1} value={counts.male} onChange={(event) => setCounts((c) => ({ ...c, male: event.target.value }))} placeholder="0" required className="premium-input h-12 w-full px-4 text-sm font-semibold shadow-sm transition group-focus-within/field:border-sky-300" /></label>
            <label className="group/field block"><FieldLabel icon={Users} label={`${singular} Female`} /><input type="number" inputMode="numeric" min={0} step={1} value={counts.female} onChange={(event) => setCounts((c) => ({ ...c, female: event.target.value }))} placeholder="0" required className="premium-input h-12 w-full px-4 text-sm font-semibold shadow-sm transition group-focus-within/field:border-sky-300" /></label>
            <label className="group/field block"><FieldLabel icon={Flame} label="Altar Call Male" /><input type="number" inputMode="numeric" min={0} step={1} value={counts.altarMale} onChange={(event) => setCounts((c) => ({ ...c, altarMale: event.target.value }))} placeholder="0" required className="premium-input h-12 w-full px-4 text-sm font-semibold shadow-sm transition group-focus-within/field:border-sky-300" /></label>
            <label className="group/field block"><FieldLabel icon={Flame} label="Altar Call Female" /><input type="number" inputMode="numeric" min={0} step={1} value={counts.altarFemale} onChange={(event) => setCounts((c) => ({ ...c, altarFemale: event.target.value }))} placeholder="0" required className="premium-input h-12 w-full px-4 text-sm font-semibold shadow-sm transition group-focus-within/field:border-sky-300" /></label>
            <label className="group/field block"><FieldLabel icon={UserPlus} label="Visitors Male" /><input type="number" inputMode="numeric" min={0} step={1} value={counts.visitorMale} onChange={(event) => setCounts((c) => ({ ...c, visitorMale: event.target.value }))} placeholder="0" required className="premium-input h-12 w-full px-4 text-sm font-semibold shadow-sm transition group-focus-within/field:border-sky-300" /></label>
            <label className="group/field block"><FieldLabel icon={UserPlus} label="Visitors Female" /><input type="number" inputMode="numeric" min={0} step={1} value={counts.visitorFemale} onChange={(event) => setCounts((c) => ({ ...c, visitorFemale: event.target.value }))} placeholder="0" required className="premium-input h-12 w-full px-4 text-sm font-semibold shadow-sm transition group-focus-within/field:border-sky-300" /></label>

            <label className="group/field block sm:col-span-2">
              <span className="mb-2 flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500"><span className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-50 text-sky-600"><Sparkles className="h-3 w-3" /></span>Striking testimony <span className="font-semibold normal-case tracking-normal text-slate-400">(optional)</span></span><span className={`text-[11px] font-bold tabular-nums ${testimony.length >= 50 ? "text-red-600" : "text-slate-400"}`}>{testimony.length}/50</span></span>
              <input value={testimony} onChange={(event) => { setTestimony(event.target.value.slice(0, 50)); setError(null); }} maxLength={50} placeholder="A striking testimony from this message…" className="premium-input h-12 w-full px-4 text-sm shadow-sm transition group-focus-within/field:border-sky-300" />
            </label>
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3 text-[11px]"><span className="font-semibold text-slate-500">Entry progress</span><strong className="font-bold text-slate-700" aria-live="polite">{completed}/8 · {progressPercent}%</strong></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 shadow-inner" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Headcount entry progress"><div className={`h-full rounded-full transition-[width] duration-500 ${completed === 8 ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gradient-to-r from-sky-400 to-blue-600"}`} style={{ width: `${progressPercent}%` }} /></div>
          </div>

          {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">One entry per message, per day. Edit an existing row if a count needs correction.</p>
            <div className="grid gap-2 sm:flex sm:justify-end">
              <button type="button" onClick={resetForm} disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"><X className="h-4 w-4" />Clear</button>
              <button type="submit" disabled={saving} className="relative inline-flex min-h-12 items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-500 px-6 py-2.5 text-sm font-bold text-white shadow-[0_18px_38px_-16px_rgba(37,99,235,.6)] transition hover:brightness-105 active:translate-y-px disabled:opacity-60"><span className="pointer-events-none absolute inset-x-3 top-1 h-px rounded-full bg-white/50" aria-hidden="true" />{saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}{editingId ? "Save changes" : "Record Headcount"}</button>
            </div>
          </div>
        </form>
      ) : (
        <section className="premium-card p-5 text-sm text-slate-500">You can view {singular} headcount records. Recording and editing headcounts requires headcount write permission.</section>
      )}

      <div className="premium-card p-4">
        <div className="mb-3 flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-950">{singular} Headcount entries</p><p className="mt-0.5 text-xs text-slate-500">{rows.length} shown · {totals.entries} recorded for {singular}</p></div><span className="hidden items-center gap-1.5 text-xs font-semibold text-slate-500 sm:flex"><span className={`h-1.5 w-1.5 rounded-full bg-emerald-400 ${query.isFetching ? "animate-pulse" : ""}`} />{query.isFetching ? "Syncing…" : "Auto-updating"}</span></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="relative"><span className="sr-only">Search headcount</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search message, session or testimony…" className="premium-input h-11 w-full pl-9 pr-3 text-sm" /></label>
          <label className="relative"><span className="sr-only">Filter by day</span><CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><select value={dayFilter} onChange={(event) => setDayFilter(event.target.value)} className="premium-input h-11 w-full pl-9 pr-3 text-sm"><option value="">All days</option><option value="Day 1">Day 1</option><option value="Day 2">Day 2</option><option value="Day 3">Day 3</option><option value="Day 4">Day 4</option><option value="Day 5">Day 5</option></select></label>
        </div>
      </div>

      <HeadcountCards
        rows={rows}
        singular={singular}
        canWrite={canWrite}
        loading={query.isLoading}
        error={query.isError}
        onEdit={startEdit}
        onDelete={setDeleteTarget}
      />

      <div className="executive-table-wrap hidden 2xl:block">
        <table className="executive-table min-w-[1280px]">
          <thead><tr>
            <th className="p-3 text-left" scope="col">Day</th>
            <th className="p-3 text-left" scope="col">Session / Message</th>
            <th className="p-3 text-right" scope="col">{singular} M</th>
            <th className="p-3 text-right" scope="col">{singular} F</th>
            <th className="p-3 text-right" scope="col">Total</th>
            <th className="p-3 text-right" scope="col">Altar M</th>
            <th className="p-3 text-right" scope="col">Altar F</th>
            <th className="p-3 text-right" scope="col">Altar Total</th>
            <th className="p-3 text-right" scope="col">Visitors M</th>
            <th className="p-3 text-right" scope="col">Visitors F</th>
            <th className="p-3 text-right" scope="col">Visitors Total</th>
            <th className="p-3 text-left" scope="col">Striking testimony</th>
            {canWrite && <th className="p-3 text-right" scope="col">Actions</th>}
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {!rows.length ? <tr><td colSpan={canWrite ? 13 : 12} className="table-empty">{query.isLoading ? <LoaderCircle className="mx-auto h-5 w-5 animate-spin" /> : query.isError ? "Headcount could not be loaded." : `No ${singular} Headcount entries yet. Record the first message above.`}</td></tr> : rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap p-3"><span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{row.dayLabel}</span></td>
                <td className="min-w-[260px] p-3"><p className="text-xs font-bold uppercase tracking-[0.06em] text-slate-400">{row.session} · {row.messageNumber}</p><p className="mt-1 break-words text-sm font-semibold leading-5 text-slate-900">{row.message}</p></td>
                <td className="p-3 text-right font-semibold tabular-nums">{row.maleCount.toLocaleString()}</td>
                <td className="p-3 text-right font-semibold tabular-nums">{row.femaleCount.toLocaleString()}</td>
                <td className="p-3 text-right"><span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold tabular-nums text-white">{(row.maleCount + row.femaleCount).toLocaleString()}</span></td>
                <td className="p-3 text-right tabular-nums text-slate-600">{row.altarCallMale.toLocaleString()}</td>
                <td className="p-3 text-right tabular-nums text-slate-600">{row.altarCallFemale.toLocaleString()}</td>
                <td className="p-3 text-right"><span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold tabular-nums text-amber-700">{(row.altarCallMale + row.altarCallFemale).toLocaleString()}</span></td>
                <td className="p-3 text-right tabular-nums text-slate-600">{(row.visitorMale ?? 0).toLocaleString()}</td>
                <td className="p-3 text-right tabular-nums text-slate-600">{(row.visitorFemale ?? 0).toLocaleString()}</td>
                <td className="p-3 text-right"><span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold tabular-nums text-sky-700">{((row.visitorMale ?? 0) + (row.visitorFemale ?? 0)).toLocaleString()}</span></td>
                <td className="max-w-[240px] p-3 text-xs leading-5 text-slate-600">{row.strikingTestimony ? <span className="inline-flex items-start gap-1.5"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />{row.strikingTestimony}</span> : <span className="text-slate-400">—</span>}</td>
                {canWrite && <td className="whitespace-nowrap p-3 text-right"><button type="button" onClick={() => startEdit(row)} className="executive-table-action"><Pencil className="mr-1.5 h-3.5 w-3.5" />Edit</button> <button type="button" onClick={() => setDeleteTarget(row)} aria-label={`Delete ${row.message}`} className="ml-1 inline-flex min-h-11 items-center justify-center rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 shadow-sm transition hover:bg-red-50"><Trash2 className="h-4 w-4" /></button></td>}
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && <tfoot><tr className="border-t-2 border-sky-100 bg-sky-50/70 font-bold text-slate-900"><td className="p-3 text-xs uppercase tracking-wide" colSpan={2}>Totals · {singular}</td><td className="p-3 text-right tabular-nums">{totals.male.toLocaleString()}</td><td className="p-3 text-right tabular-nums">{totals.female.toLocaleString()}</td><td className="p-3 text-right tabular-nums">{attendanceTotal.toLocaleString()}</td><td className="p-3 text-right tabular-nums">{totals.altarMale.toLocaleString()}</td><td className="p-3 text-right tabular-nums">{totals.altarFemale.toLocaleString()}</td><td className="p-3 text-right tabular-nums">{altarTotal.toLocaleString()}</td><td className="p-3 text-right tabular-nums">{totals.visitorMale.toLocaleString()}</td><td className="p-3 text-right tabular-nums">{totals.visitorFemale.toLocaleString()}</td><td className="p-3 text-right tabular-nums">{(totals.visitorMale + totals.visitorFemale).toLocaleString()}</td><td className="p-3 text-xs font-medium text-slate-500" colSpan={canWrite ? 2 : 1}>{totals.entries} sessions recorded</td></tr></tfoot>}
        </table>
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-3 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="delete-headcount-title">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg shadow-red-500/30"><Trash2 className="h-5 w-5" /></span><div><h2 id="delete-headcount-title" className="text-lg font-bold tracking-[-0.02em] text-slate-950">Delete this headcount?</h2><p className="mt-1 text-sm leading-6 text-slate-500">{deleteTarget.dayLabel} · {deleteTarget.session} — {deleteTarget.message}. This cannot be undone.</p></div></div>
            <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setDeleteTarget(null)} disabled={deleting} className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-60">Cancel</button><button type="button" onClick={() => void confirmDelete()} disabled={deleting} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 px-4 py-2 text-sm font-bold text-white shadow-sm disabled:opacity-60">{deleting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}Delete entry</button></div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
