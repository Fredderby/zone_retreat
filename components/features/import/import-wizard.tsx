"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Columns3, Copy, FileSpreadsheet, GitCompareArrows, LoaderCircle, Sparkles, UploadCloud, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { invalidateFor } from "@/lib/query/keys";
import { PreviewTable } from "./preview-table";

const steps = ["Select", "Preview", "Column validation", "Duplicate check", "Confirm", "Summary"];

type PreviewResponse = {
  previewToken: string;
  preview: { index: number; values: Record<string, string> }[];
  validationCounts: { totalRows: number; validRows: number; invalidRows: number };
  validationErrors: { index: number; errors: string[] }[];
  mappedColumns: string[];
  totalRows: number;
  fileHash: string;
  alreadyImported?: boolean;
};

type ImportSummary = {
  batchId: string;
  totalRows: number;
  imported: number;
  exactDuplicates: number;
  possibleDuplicates: number;
  invalid: number;
  importedAt: string;
  administrator: string;
};

export function ImportWizard() {
  const [step, setStep] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [duplicates, setDuplicates] = useState<{ exactDuplicates?: number; possibleDuplicates?: number } | null>(null);
  const [result, setResult] = useState<ImportSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => { setHydrated(true); }, []);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError(null); setFileName(file.name);
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await fetch("/api/import/preview", { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not read this file.");
      setPreview(body);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this file.");
      toast.error("Import failed safely. No records were changed.");
    } finally { setBusy(false); }
  }

  async function checkDuplicates() {
    if (!preview) return;
    setBusy(true); setError(null);
    try {
      const response = await fetch(`/api/import/${preview.previewToken}/duplicates`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not check duplicates.");
      setDuplicates(body); setStep(4);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not check duplicates."); }
    finally { setBusy(false); }
  }

  async function confirmImport() {
    if (!preview) return;
    setBusy(true); setError(null);
    try {
      const response = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: preview.previewToken }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Import failed.");
      setResult(body); setStep(6); await invalidateFor("import", queryClient); toast.success("Import completed.");
    } catch (err) { setError(err instanceof Error ? err.message : "Import failed."); }
    finally { setBusy(false); }
  }

  return (
    <div data-wizard="import" data-hydrated={hydrated ? "true" : "false"} className="mx-auto max-w-6xl px-1 py-2">
      <PageHeader eyebrow="Data intake" title="Excel registration import" description="Upload .xlsx, .xls or CSV and validate every original field before a single record is inserted." meta={<><span>25-field mapping</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Preview before commit</span></>} />

      <ol className="mt-5 flex flex-wrap gap-2">
        {steps.map((label, i) => {
          const n = i + 1;
          return (
            <li key={label} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors ${step === n ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm" : step > n ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-[var(--border)] bg-white/55 text-[var(--muted-foreground)]"}`}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-[10px]">{step > n ? "✓" : n}</span>
              {label}
            </li>
          );
        })}
      </ol>

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}

      {step === 1 && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files[0]); }}
          className={`rounded-2xl border-2 border-dashed bg-white p-10 text-center transition ${dragging ? "border-blue-500 bg-blue-50" : "border-slate-300"}`}
        >
          <UploadCloud className="mx-auto h-10 w-10 text-blue-600" />
          <p className="mt-4 text-base font-semibold text-slate-800">Drop a registration workbook here</p>
          <p className="mt-1 text-sm text-slate-500">.xlsx, .xls, .csv · maximum 10 MB · all 25 fields must be present</p>
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm disabled:opacity-60">
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
            Select file
          </button>
          <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        </div>
      )}

      {step > 1 && step < 6 && preview && (
        <div className="premium-card space-y-5 p-5">
          {fileName && <p className="text-sm font-medium text-slate-700">{fileName}</p>}

          {step === 2 && <PreviewTable rows={preview.preview} />}

          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard title="Mapped columns" value={25} icon={Columns3} hint="Registration fields" />
              <StatCard title="Valid rows" value={preview.validationCounts.validRows} icon={CheckCircle2} percentage={preview.totalRows ? Math.round((preview.validationCounts.validRows / preview.totalRows) * 1000) / 10 : 0} hint="Ready to import" />
              <StatCard title="Invalid rows" value={preview.validationCounts.invalidRows} icon={XCircle} percentage={preview.totalRows ? Math.round((preview.validationCounts.invalidRows / preview.totalRows) * 1000) / 10 : 0} hint="Needs correction" />
              {preview.validationErrors.slice(0, 12).map((v) => <div key={v.index} className="rounded-lg border border-red-200 p-3 text-xs text-red-700 sm:col-span-3">Row {v.index}: {v.errors.join(" ")}</div>)}
            </div>
          )}

          {step === 4 && (
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard title="Exact duplicates" value={duplicates?.exactDuplicates ?? 0} icon={Copy} percentage={preview.totalRows ? Math.round((((duplicates?.exactDuplicates ?? 0) / preview.totalRows) * 1000) / 10) : 0} hint="Skipped on import" loading={!duplicates} />
              <StatCard title="Possible duplicates" value={duplicates?.possibleDuplicates ?? 0} icon={GitCompareArrows} percentage={preview.totalRows ? Math.round((((duplicates?.possibleDuplicates ?? 0) / preview.totalRows) * 1000) / 10) : 0} hint="Held for review" loading={!duplicates} />
              <StatCard title="Likely new" value={preview.totalRows - (duplicates?.exactDuplicates ?? 0) - (duplicates?.possibleDuplicates ?? 0) - preview.validationCounts.invalidRows} icon={Sparkles} percentage={preview.totalRows ? Math.round((((preview.totalRows - (duplicates?.exactDuplicates ?? 0) - (duplicates?.possibleDuplicates ?? 0) - preview.validationCounts.invalidRows) / preview.totalRows) * 1000) / 10) : 0} hint="Ready to insert" loading={!duplicates} />
            </div>
          )}

          {step === 5 && (
            <div className="rounded-lg border border-slate-200 p-4 text-sm text-slate-600">
              <p className="font-semibold text-slate-800">Ready to import {preview.totalRows} rows.</p>
              <p className="mt-2">Existing registrations will not be overwritten. Exact duplicates will be skipped; possible duplicates will wait for administrator review.</p>
              {preview.alreadyImported && <p className="mt-3 text-amber-700">This exact file appears to have been uploaded before; repeated insertion will be prevented.</p>}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setStep((s) => s - 1)} disabled={busy || step === 1} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-40">Back</button>
            <div className="flex gap-2">
              {step === 2 && <button type="button" onClick={() => setStep(3)} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm">Continue</button>}
              {step === 3 && <button type="button" onClick={checkDuplicates} disabled={busy} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm disabled:opacity-60">Check duplicates</button>}
              {step === 4 && <button type="button" onClick={() => setStep(5)} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm">Continue</button>}
              {step === 5 && <button type="button" onClick={confirmImport} disabled={busy} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm disabled:opacity-60">Confirm import</button>}
            </div>
          </div>
        </div>
      )}

      {step === 6 && result && (
        <div className="premium-card p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
          <h2 className="mt-4 text-xl font-semibold">Import complete</h2>
          <div className="mx-auto mt-6 grid max-w-5xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
            <StatCard title="Total rows" value={result.totalRows} icon={FileSpreadsheet} hint="Rows processed" />
            <StatCard title="Imported" value={result.imported} icon={CheckCircle2} percentage={result.totalRows ? Math.round((result.imported / result.totalRows) * 1000) / 10 : 0} hint="Inserted registrations" />
            <StatCard title="Exact duplicates" value={result.exactDuplicates} icon={Copy} percentage={result.totalRows ? Math.round((result.exactDuplicates / result.totalRows) * 1000) / 10 : 0} hint="Skipped" />
            <StatCard title="Possible duplicates" value={result.possibleDuplicates} icon={GitCompareArrows} percentage={result.totalRows ? Math.round((result.possibleDuplicates / result.totalRows) * 1000) / 10 : 0} hint="Held for review" />
            <StatCard title="Invalid" value={result.invalid} icon={XCircle} percentage={result.totalRows ? Math.round((result.invalid / result.totalRows) * 1000) / 10 : 0} hint="Rejected rows" />
            <StatCard title="Administrator" value={0} displayValue={result.administrator} icon={CheckCircle2} hint={new Date(result.importedAt).toLocaleString()} />
          </div>
          <p className="sr-only">{new Date(result.importedAt).toLocaleString()}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {result.invalid > 0 && <a href={`/api/import/${result.batchId}/report`} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Download error report</a>}
            {result.possibleDuplicates > 0 && <a href="/import/review" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm">Review possible duplicates</a>}
          </div>
        </div>
      )}
    </div>
  );
}
