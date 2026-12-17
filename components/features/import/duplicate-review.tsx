"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Filter, LoaderCircle, Search } from "lucide-react";
import { invalidateFor } from "@/lib/query/keys";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PageHeader } from "@/components/layout/page-header";
import { FIELD_KEYS } from "@/lib/normalize";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState, type BadgeTone } from "@/components/features/common/mobile-cards";

type ReviewType = "SAME_CONTACT_DIFF_NAME" | "SAME_NAME_DIFF_CONTACT" | "MISSING_CONTACT";
type Candidate = { values?: Record<string, string>; normalizedName?: string; normalizedPhone?: string | null };
type ReviewRow = {
  id: string; type: ReviewType; status: string; sourceRowIndex: number; candidateJson: string;
  existingRegistrationId: string | null; createdAt: string; candidate: Candidate;
  existingRegistration: { id: string; fullNameRaw: string; contactRaw: string | null; normalizedPhone: string | null; whatsappRaw: string | null; localAssemblyRaw: string | null; districtRaw: string | null; regionGroupRaw: string | null } | null;
};

const typeLabels: Record<ReviewType, string> = {
  SAME_CONTACT_DIFF_NAME: "Same contact, different name",
  SAME_NAME_DIFF_CONTACT: "Same name, different contact",
  MISSING_CONTACT: "Missing contact number",
};

const statusLabels: Record<string, string> = { PENDING: "Pending", KEPT_AS_IS: "Kept as is", CORRECTED: "Corrected", DISMISSED: "Dismissed" };
const statusTones: Record<string, BadgeTone> = { PENDING: "amber", KEPT_AS_IS: "emerald", CORRECTED: "blue", DISMISSED: "slate" };
const similarityLabels: Record<ReviewType, string> = { SAME_CONTACT_DIFF_NAME: "Shared contact number", SAME_NAME_DIFF_CONTACT: "Shared full name", MISSING_CONTACT: "Missing contact number" };

function cell(value: unknown, fallback = "—"): string { return String(value ?? "").trim() || fallback; }
function initials(value: string): string { return value.trim().split(/\s+/).filter((part) => /[a-z0-9]/i.test(part)).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"; }

type Decision = { id: string; mode: "KEEP_AS_IS" | "NEW_NUMBER"; candidate: Candidate };

export function DuplicateCards({ rows, onDecision, busy = false }: { rows: ReviewRow[]; onDecision: (decision: Decision) => void; busy?: boolean }) {
  return (
    <MobileCardList label="Possible duplicates as cards">
      {busy ? <MobileCardState state="loading" message="Loading reviews…" /> : !rows.length ? <MobileCardState state="empty" message="No possible duplicates in this view." /> : rows.map((row) => {
        const values = row.candidate?.values ?? {};
        const name = cell(values.fullName, "(No name)");
        const pending = row.status === "PENDING";
        return (
          <MobileCard
            key={row.id}
            title={name}
            subtitle={cell(values.registrationCode, `Row ${row.sourceRowIndex}`)}
            initials={initials(name)}
            badge={<MobileBadge tone={statusTones[row.status] ?? "slate"}>{statusLabels[row.status] ?? row.status}</MobileBadge>}
            fields={[
              { label: "Contact", value: cell(values.contactNumber, "Missing"), breakAll: true },
              { label: "Local assembly", value: cell(values.localAssembly) },
              { label: "District", value: cell(values.district) },
              { label: "Type", value: typeLabels[row.type] },
              { label: "Similarity", value: similarityLabels[row.type] },
              { label: "Existing match", value: row.existingRegistration ? <>{cell(row.existingRegistration.fullNameRaw)}{row.existingRegistration.contactRaw && <span className="mt-1 block break-all [overflow-wrap:anywhere]">{row.existingRegistration.contactRaw}</span>}</> : "—" },
            ]}
            actions={pending ? <>
              <button type="button" onClick={() => onDecision({ id: row.id, mode: "KEEP_AS_IS", candidate: row.candidate })} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-green-200 bg-white px-4 text-xs font-semibold text-green-800 transition hover:bg-green-50">Keep as is</button>
              <button type="button" onClick={() => onDecision({ id: row.id, mode: "NEW_NUMBER", candidate: row.candidate })} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-blue-200 bg-white px-4 text-xs font-semibold text-blue-800 transition hover:bg-blue-50">Enter a new number</button>
            </> : <span className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden="true" />Resolved</span>}
          />
        );
      })}
    </MobileCardList>
  );
}

export function DuplicateReview() {
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("PENDING");
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Decision | null>(null);
  const queryClient = useQueryClient();

  const queryString = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), pageSize: String(pageSize), status });
    if (type) p.set("type", type);
    return p.toString();
  }, [page, pageSize, status, type]);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/reviews?${queryString}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not load reviews.");
      setRows(body.rows); setTotal(body.total);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not load reviews."); }
    finally { setBusy(false); }
  }, [queryString]);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-1 py-2">
      <PageHeader eyebrow="Duplicate control" title="Possible duplicates" description="Held registrations are preserved but not inserted until an authorised administrator decides." meta={<><span>{total.toLocaleString()} matching reviews</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>No silent overwrite</span></>} />

      <div className="premium-card grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]">
        <label className="text-sm"><span className="mb-1.5 flex items-center gap-1.5 font-medium text-slate-700"><Filter className="h-3.5 w-3.5" />Type</span><select className="premium-input h-10 w-full px-2" value={type} onChange={(e) => { setPage(1); setType(e.target.value); }}><option value="">All types</option><option value="SAME_CONTACT_DIFF_NAME">Same contact, different name</option><option value="SAME_NAME_DIFF_CONTACT">Same name, different contact</option><option value="MISSING_CONTACT">Missing contact</option></select></label>
        <label className="text-sm"><span className="mb-1.5 block font-medium text-slate-700">Status</span><select className="premium-input h-10 w-full px-2" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}><option value="PENDING">Pending</option><option value="KEPT_AS_IS">Kept as is</option><option value="CORRECTED">Corrected</option><option value="DISMISSED">Dismissed</option><option value="ALL">All</option></select></label>
        <div className="flex items-end"><button type="button" onClick={() => void load()} className="flex h-10 items-center gap-2 rounded-lg border px-3 text-sm"><Search className="h-4 w-4" />Refresh</button></div>
      </div>

      <DuplicateCards rows={rows} onDecision={(decision) => setDialog(decision)} busy={busy} />

      <div className="executive-table-wrap hidden 2xl:block">
        <table className="executive-table min-w-[950px]">
          <thead><tr><th className="p-3 text-left">Row</th><th className="p-3 text-left">Candidate</th><th className="p-3 text-left">Type</th><th className="p-3 text-left">Contact</th><th className="p-3 text-left">Existing match</th><th className="p-3 text-left">Status</th><th className="p-3 text-right">Decision</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {!rows.length && <tr><td colSpan={7} className="p-8 text-center text-slate-500">{busy ? "Loading…" : "No possible duplicates in this view."}</td></tr>}
            {rows.map((row) => {
              const values = row.candidate?.values ?? {};
              return (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="p-3 text-slate-400">{row.sourceRowIndex}</td>
                  <td className="p-3"><p className="font-medium">{values.fullName || "(No name)"}</p><p className="text-xs text-slate-500">{values.localAssembly || "—"} · {values.district || "—"}</p></td>
                  <td className="p-3"><span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">{typeLabels[row.type]}</span></td>
                  <td className="p-3 font-mono text-xs">{values.contactNumber || "Missing"}</td>
                  <td className="p-3 text-xs">{row.existingRegistration?.fullNameRaw ?? "—"}{row.existingRegistration?.contactRaw && <p className="font-mono text-slate-500">{row.existingRegistration.contactRaw}</p>}</td>
                  <td className="p-3 text-xs font-semibold">{row.status}</td>
                  <td className="p-3"><div className="flex justify-end gap-2">{row.status === "PENDING" ? <><button type="button" onClick={() => setDialog({ id: row.id, mode: "KEEP_AS_IS", candidate: row.candidate })} className="rounded-lg border border-green-200 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50">Keep as is</button><button type="button" onClick={() => setDialog({ id: row.id, mode: "NEW_NUMBER", candidate: row.candidate })} className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50">Enter a new number</button></> : <CheckCircle2 className="mx-3 h-4 w-4 text-green-600" />}</div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-500"><span>{total} records</span><div className="flex gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><span>Page {page}</span><button type="button" disabled={page * pageSize >= total} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></div>

      {dialog && <ReviewDialog key={dialog.id + dialog.mode} dialog={dialog} onClose={() => setDialog(null)} onResolved={async () => { setDialog(null); await load(); await invalidateFor("review", queryClient); }} />}
    </div>
  );
}

function ReviewDialog({ dialog, onClose, onResolved }: { dialog: { id: string; mode: "KEEP_AS_IS" | "NEW_NUMBER"; candidate: Candidate }; onClose: () => void; onResolved: () => Promise<void> }) {
  const values = dialog.candidate.values ?? {};
  const schema = z.object({ fullNameRaw: z.string().optional(), contactRaw: z.string().optional(), whatsappRaw: z.string().optional() }).superRefine((value, ctx) => {
    if (dialog.mode === "NEW_NUMBER" && !value.contactRaw?.trim()) ctx.addIssue({ code: "custom", path: ["contactRaw"], message: "Enter a new contact number." });
  });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { fullNameRaw: values.fullName ?? "", contactRaw: values.contactNumber ?? "", whatsappRaw: values.whatsappNumber ?? "" } });

  const submit = async (form: z.infer<typeof schema>) => {
    const response = await fetch(`/api/reviews/${dialog.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision: dialog.mode, edits: dialog.mode === "KEEP_AS_IS" ? {} : form }) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) { toast.error(body.error ?? "Could not resolve this review."); return; }
    toast.success(dialog.mode === "KEEP_AS_IS" ? "Kept as a separate registration." : "Corrected registration added.");
    await onResolved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true">
      <form onSubmit={handleSubmit(submit)} className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-5 shadow-2xl">
        <h2 className="text-lg font-semibold">{dialog.mode === "KEEP_AS_IS" ? "Confirm keep as separate registration" : "Enter a new number"}</h2>
        <p className="mt-1 text-sm text-slate-500">No existing registration will be overwritten. Contact sharing by family members is permitted after review.</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4"><p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Candidate</p>{values.fullName && <p className="font-medium">{values.fullName}</p>}<p className="mt-1 font-mono text-sm text-slate-600">{values.contactNumber || "Missing contact"}</p><details className="mt-4"><summary className="cursor-pointer text-sm font-semibold">All 25 original fields</summary><dl className="mt-3 space-y-2 text-xs">{FIELD_KEYS.map((key) => <div key={key} className="grid grid-cols-[10rem_1fr] gap-2 border-t border-slate-100 pt-2"><dt className="font-semibold text-slate-500">{key}</dt><dd className="break-words text-slate-800">{values[key] || <span className="text-slate-400">Response missing or unclear</span>}</dd></div>)}</dl></details></div>
          <div className="space-y-3 rounded-xl border border-slate-200 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your confirmation</p>
            <label className="block text-sm"><span className="mb-1 block font-medium">Full name (optional correction)</span><input className="h-10 w-full rounded-lg border px-3" {...register("fullNameRaw")} /></label>
            {dialog.mode === "NEW_NUMBER" && <label className="block text-sm"><span className="mb-1 block font-medium">New contact number</span><input className="h-10 w-full rounded-lg border px-3" {...register("contactRaw")} />{errors.contactRaw && <p className="mt-1 text-xs text-red-600">{errors.contactRaw.message}</p>}</label>}
            <label className="block text-sm"><span className="mb-1 block font-medium">WhatsApp number (optional)</span><input className="h-10 w-full rounded-lg border px-3" {...register("whatsappRaw")} /></label>
            {dialog.mode === "KEEP_AS_IS" && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">The registration will be inserted exactly as submitted.</p>}
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={isSubmitting} className="flex items-center gap-2 rounded-lg bg-[#0b1f3a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}Confirm</button></div>
      </form>
    </div>
  );
}
