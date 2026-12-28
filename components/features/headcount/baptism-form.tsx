"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Droplets, LoaderCircle, RotateCcw, ShieldCheck, User, Users } from "lucide-react";
import { toast } from "sonner";
import { BAPTISM_CATEGORIES, EMPTY_BAPTISM, baptismSubmitSchema, type BaptismSubmit } from "@/lib/baptism";
import { HEADCOUNT_CATEGORIES } from "@/lib/headcount-data";

type CountFields = Record<string, { male: string; female: string }>;
type BaptismResponse = { counts: BaptismSubmit; updatedAt: string | null };

function toFields(counts: BaptismSubmit): CountFields {
  return Object.fromEntries(BAPTISM_CATEGORIES.map((category) => [category, {
    male: String(counts[category]?.maleCount ?? 0),
    female: String(counts[category]?.femaleCount ?? 0),
  }]));
}

function formatSaved(iso: string | null): string {
  if (!iso) return "Not saved yet";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not saved yet";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

export function BaptismForm({ canWrite }: { canWrite: boolean }) {
  const queryClient = useQueryClient();
  const [fields, setFields] = useState<CountFields>(() => toFields(EMPTY_BAPTISM));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["baptism"],
    queryFn: async () => {
      const response = await fetch("/api/baptism");
      if (!response.ok) throw new Error("Could not load baptism breakdown");
      return response.json() as Promise<BaptismResponse>;
    },
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    if (query.data && !dirty) {
      setFields(toFields(query.data.counts));
    }
  }, [query.data, dirty]);

  const preview = useMemo(() => {
    const parsed = baptismSubmitSchema.safeParse(Object.fromEntries(BAPTISM_CATEGORIES.map((category) => [category, {
      maleCount: fields[category]?.male === "" ? -1 : Number(fields[category]?.male ?? 0),
      femaleCount: fields[category]?.female === "" ? -1 : Number(fields[category]?.female ?? 0),
    }])));
    if (parsed.success) return parsed.data;
    const fallback: BaptismSubmit = {
      ADULT: { maleCount: 0, femaleCount: 0 },
      YOUTH: { maleCount: 0, femaleCount: 0 },
      CHILDREN: { maleCount: 0, femaleCount: 0 },
      CAMPUS: { maleCount: 0, femaleCount: 0 },
    };
    for (const category of BAPTISM_CATEGORIES) {
      fallback[category] = {
        maleCount: Math.max(0, Number(fields[category]?.male) || 0),
        femaleCount: Math.max(0, Number(fields[category]?.female) || 0),
      };
    }
    return fallback;
  }, [fields]);

  const totalMale = BAPTISM_CATEGORIES.reduce((sum, key) => sum + preview[key].maleCount, 0);
  const totalFemale = BAPTISM_CATEGORIES.reduce((sum, key) => sum + preview[key].femaleCount, 0);
  const totalBaptised = totalMale + totalFemale;

  function updateField(category: string, field: "male" | "female", value: string) {
    if (!/^\d*$/.test(value)) return;
    setDirty(true);
    setError(null);
    setFields((current) => ({ ...current, [category]: { ...(current[category] ?? { male: "0", female: "0" }), [field]: value } }));
  }

  function reset() {
    setFields(toFields(query.data?.counts ?? EMPTY_BAPTISM));
    setDirty(false);
    setError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite) return;
    const payload = Object.fromEntries(BAPTISM_CATEGORIES.map((category) => [category, {
      maleCount: fields[category]?.male === "" ? -1 : Number(fields[category]?.male ?? 0),
      femaleCount: fields[category]?.female === "" ? -1 : Number(fields[category]?.female ?? 0),
    }]));
    const parsed = baptismSubmitSchema.safeParse(payload);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Enter valid counts for every category.";
      setError(message);
      toast.error(message);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/baptism", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not save baptism breakdown.");
      toast.success("Baptism breakdown saved.");
      setDirty(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["baptism"] }),
        queryClient.invalidateQueries({ queryKey: ["reports"] }),
      ]);
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Could not save baptism breakdown.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={submit} noValidate className="relative scroll-mt-6 overflow-hidden rounded-[1.45rem] border border-[#dbe7f4] bg-gradient-to-b from-white to-[#f8fbff] p-5 shadow-[0_28px_70px_-42px_rgba(15,31,51,.5)] ring-1 ring-white/70 sm:p-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-full bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" />
        <div className="relative mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.1rem] bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_16px_34px_-14px_rgba(37,99,235,.55)]" aria-hidden="true"><Droplets className="h-6 w-6" /></span>
            <div>
              <h2 className="text-lg font-black tracking-[-0.02em] text-slate-950">Baptism breakdown</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">Record male and female baptisms for Adult, Youth, Children and Campus. Totals appear automatically on the executive report.</p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-500">
            <span className={`h-1.5 w-1.5 rounded-full bg-emerald-400 ${query.isFetching ? "animate-pulse" : ""}`} aria-hidden="true" />{query.isFetching ? "Syncing…" : `Saved ${formatSaved(query.data?.updatedAt ?? null)}`}
          </span>
        </div>

        <div className="relative grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {BAPTISM_CATEGORIES.map((category) => {
            const meta = HEADCOUNT_CATEGORIES.find((entry) => entry.key === category);
            const label = meta?.label ?? category;
            const total = preview[category].maleCount + preview[category].femaleCount;
            return (
              <div key={category} className="rounded-2xl border border-[#dbe7f4] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-800">{label}</p>
                  <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-sky-700">{total.toLocaleString()} total</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-blue-600"><User className="h-3 w-3" aria-hidden="true" />Male</span>
                    <input type="number" inputMode="numeric" min={0} step={1} value={fields[category]?.male ?? "0"} onChange={(event) => updateField(category, "male", event.target.value)} disabled={!canWrite || saving} required className="premium-input h-11 w-full px-3 text-sm font-semibold tabular-nums disabled:opacity-60" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-rose-600"><Users className="h-3 w-3" aria-hidden="true" />Female</span>
                    <input type="number" inputMode="numeric" min={0} step={1} value={fields[category]?.female ?? "0"} onChange={(event) => updateField(category, "female", event.target.value)} disabled={!canWrite || saving} required className="premium-input h-11 w-full px-3 text-sm font-semibold tabular-nums disabled:opacity-60" />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        {error && <p role="alert" className="relative mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

        {canWrite ? (
          <div className="relative mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">Counts are saved by category and reflected immediately in the report and PDF.</p>
            <div className="grid gap-2 sm:flex sm:justify-end">
              <button type="button" onClick={reset} disabled={saving || !dirty} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"><RotateCcw className="h-4 w-4" aria-hidden="true" />Reset</button>
              <button type="submit" disabled={saving} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-500 px-6 py-2.5 text-sm font-bold text-white shadow-[0_18px_38px_-16px_rgba(37,99,235,.6)] transition hover:brightness-105 active:translate-y-px disabled:opacity-60">{saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}{dirty ? "Save baptism breakdown" : "Update baptism breakdown"}</button>
            </div>
          </div>
        ) : (
          <p className="relative mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500">You can view the baptism breakdown. Recording counts requires headcount write permission.</p>
        )}
      </form>

      <section className="premium-card p-5 sm:p-6" aria-labelledby="baptism-summary-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="baptism-summary-heading" className="flex items-center gap-2 text-[12px] font-semibold tracking-[-0.01em] text-slate-900"><span className="h-3 w-[2px] rounded-full bg-gradient-to-b from-sky-500 to-blue-600" aria-hidden="true" />Baptism summary</h3>
            <p className="mt-1 text-[11px] text-slate-500">Current totals across every category, with male and female splits.</p>
          </div>
          <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-bold tabular-nums text-sky-700">{totalBaptised.toLocaleString()} baptised</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Total baptised", value: totalBaptised, tone: "from-[#0b1f3a] to-[#1d4ed8]" },
            { label: "Male", value: totalMale, tone: "from-blue-500 to-blue-600" },
            { label: "Female", value: totalFemale, tone: "from-rose-400 to-rose-500" },
          ].map((item) => (
            <div key={item.label} className="relative overflow-hidden rounded-2xl border border-[#dbe7f4] bg-white p-4 shadow-sm">
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${item.tone}`} />
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{item.label}</p>
              <p className="mt-1.5 text-[2rem] font-black leading-none tabular-nums tracking-[-0.04em] text-slate-950">{item.value.toLocaleString()}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {BAPTISM_CATEGORIES.map((category) => {
            const meta = HEADCOUNT_CATEGORIES.find((entry) => entry.key === category);
            const counts = preview[category];
            const total = counts.maleCount + counts.femaleCount;
            return (
              <div key={category} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">{meta?.label ?? category}</p>
                  <strong className="text-sm font-black tabular-nums text-slate-950">{total.toLocaleString()}</strong>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] font-bold tabular-nums">
                  <span className="text-sky-700">Male {counts.maleCount.toLocaleString()}</span>
                  <span className="text-rose-600">Female {counts.femaleCount.toLocaleString()}</span>
                </div>
                <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                  {counts.maleCount > 0 && <div className="h-full bg-sky-500" style={{ width: `${(counts.maleCount / Math.max(1, total)) * 100}%` }} />}
                  {counts.femaleCount > 0 && <div className="h-full bg-rose-500" style={{ width: `${(counts.femaleCount / Math.max(1, total)) * 100}%` }} />}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-400"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />Baptism counts are maintained independently from message headcounts and altar call totals.</p>
      </section>
    </div>
  );
}
