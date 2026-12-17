"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DatabaseBackup, Download, LoaderCircle, RotateCcw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState } from "@/components/features/common/mobile-cards";
import { invalidateFor, queryKeys } from "@/lib/query/keys";

type Backup = { id: string; fileName: string; createdAt: string; sizeBytes: number; status: string; createdById: string; administrator?: string | null; type: string; checksumSha256?: string | null };
function size(bytes: number) { if (!bytes) return "0 B"; const units = ["B", "KB", "MB", "GB"]; const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024))); return `${(bytes / 1024 ** i).toFixed(1)} ${units[i]}`; }

function statusBadge(status: string): { tone: "emerald" | "amber" | "rose"; label: string } {
  if (status === "COMPLETED") return { tone: "emerald", label: "Completed" };
  if (status === "CREATING") return { tone: "amber", label: "Creating" };
  return { tone: "rose", label: status ? status.charAt(0) + status.slice(1).toLowerCase() : "Unknown" };
}
function shortChecksum(value?: string | null): string { return value ? `${value.slice(0, 12)}…${value.slice(-6)}` : "Not yet recorded"; }

export function BackupCards({
  backups,
  loading = false,
  error = false,
  busy = false,
  onRestore,
}: {
  backups: Backup[];
  loading?: boolean;
  error?: boolean;
  busy?: boolean;
  onRestore: (backup: Backup) => void;
}) {
  return (
    <MobileCardList label="Backups as cards">
      {loading ? (
        <MobileCardState state="loading" message="Loading backups…" />
      ) : error ? (
        <MobileCardState state="error" message="Backups could not be loaded." />
      ) : !backups.length ? (
        <MobileCardState state="empty" message="No backups yet. Create your first backup." />
      ) : backups.map((backup) => {
        const status = statusBadge(backup.status);
        return (
          <MobileCard
            key={backup.id}
            title={backup.fileName}
            subtitle={backup.type}
            badge={<MobileBadge tone={status.tone}>{status.label}</MobileBadge>}
            fields={[
              { label: "Size", value: size(backup.sizeBytes) },
              { label: "Created", value: new Date(backup.createdAt).toLocaleString() },
              { label: "Administrator", value: backup.administrator ?? backup.createdById },
              { label: "Checksum", value: shortChecksum(backup.checksumSha256), breakAll: true },
              { label: "Verification", value: backup.checksumSha256 ? "Checksum recorded" : "Pending verification" },
            ]}
            actions={backup.status === "COMPLETED" ? (
              <div className="flex w-full flex-wrap justify-end gap-2">
                <a
                  href={`/api/backups/${backup.id}/download`}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[0.65rem] border border-slate-300 px-3 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />Download
                </a>
                <button
                  type="button"
                  onClick={() => onRestore(backup)}
                  disabled={busy}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[0.65rem] border border-rose-200 px-3 text-[11px] font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" />Restore
                </button>
              </div>
            ) : undefined}
          />
        );
      })}
    </MobileCardList>
  );
}

export function BackupList() {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [restoreFor, setRestoreFor] = useState<Backup | null>(null);
  const [restorePhrase, setRestorePhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: queryKeys.backups, queryFn: async () => { const r = await fetch("/api/backups"); if (!r.ok) throw new Error("Could not load backups"); return r.json() as Promise<Backup[]>; } });
  const backups = query.data ?? [];

  async function restore(backup: Backup) {
    setBusy(true);
    try {
      const response = await fetch("/api/backups/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: backup.id, confirmation: restorePhrase }) });
      const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error ?? "Restore failed.");
      toast.success("Restore completed. A safety backup was created first."); setRestoreFor(null); setRestorePhrase(""); await invalidateFor("restore", queryClient);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Restore failed."); } finally { setBusy(false); }
  }

  async function createBackup() {
    setBusy(true);
    try { const response = await fetch("/api/backups", { method: "POST" }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error ?? "Backup failed."); toast.success("Backup created successfully."); setConfirming(false); await invalidateFor("backup", queryClient); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Backup failed."); } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-1 py-2">
      <PageHeader eyebrow="Resilience" title="Backup & Restore" description="Protected logical MySQL snapshots with checksum verification, safety backups and guarded restoration." actions={<button type="button" onClick={() => setConfirming(true)} className="header-action-primary"><DatabaseBackup className="h-4 w-4" />Create backup now</button>} meta={<><span>{backups.filter((b) => b.status === "COMPLETED").length.toLocaleString()} completed</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Protected server storage</span></>} />
      <div className="grid gap-4 sm:grid-cols-3"><div className="premium-card p-4"><p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500">Backups</p><p className="mt-2 text-[2rem] font-semibold leading-none tracking-[-0.04em]">{backups.filter((b) => b.status === "COMPLETED").length}</p></div><div className="premium-card p-4"><p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500">Storage protected</p><p className="mt-2 flex items-center gap-2 text-lg font-semibold"><ShieldCheck className="h-5 w-5 text-emerald-700" />Server-side only</p></div><div className="premium-card p-4"><p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500">Total backup size</p><p className="mt-2 text-[2rem] font-semibold leading-none tracking-[-0.04em]">{size(backups.reduce((sum, b) => sum + (b.sizeBytes ?? 0), 0))}</p></div></div>
      <BackupCards
        backups={backups}
        loading={query.isLoading}
        error={query.isError}
        busy={busy}
        onRestore={(backup) => { setRestoreFor(backup); setRestorePhrase(""); }}
      />

      <div className="executive-table-wrap hidden 2xl:block">
        <table className="executive-table min-w-[1100px]">
          <thead><tr><th className="p-3 text-left">Backup filename</th><th className="p-3 text-left">Date &amp; time</th><th className="p-3 text-left">Size</th><th className="p-3 text-left">Status</th><th className="p-3 text-left">Administrator</th><th className="p-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {!backups.length ? <tr><td colSpan={6} className="p-8 text-center text-slate-500">No backups yet. Create your first backup.</td></tr> : backups.map((backup) => (
              <tr key={backup.id} className="hover:bg-slate-50">
                <td className="p-3 font-mono text-xs font-semibold">{backup.fileName}</td><td className="p-3 whitespace-nowrap">{new Date(backup.createdAt).toLocaleString()}</td><td className="p-3">{size(backup.sizeBytes)}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${backup.status === "COMPLETED" ? "bg-green-50 text-green-700" : backup.status === "CREATING" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"}`}>{backup.status}</span></td>
                <td className="p-3">{backup.administrator ?? backup.createdById}</td>
                <td className="p-3"><div className="flex justify-end gap-2">{backup.status === "COMPLETED" ? <><a href={`/api/backups/${backup.id}/download`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Download</a><button type="button" onClick={() => { setRestoreFor(backup); setRestorePhrase(""); }} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50">Restore</button></> : "—"}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirming && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-semibold">Create a full database backup?</h2><p className="mt-3 text-sm leading-relaxed text-slate-600">A protected, transaction-consistent logical MySQL snapshot will be created and recorded. Original uploaded files and import reports are stored separately. No database passwords are included.</p><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setConfirming(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="button" disabled={busy} onClick={() => void createBackup()} className="inline-flex items-center gap-2 rounded-lg bg-[#0b1f3a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}Create backup</button></div></div></div>}

      {restoreFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true">
          <form onSubmit={(e) => { e.preventDefault(); void restore(restoreFor); }} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-red-800">Restore database backup?</h2>
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"><strong>Warning:</strong> restoration replaces current application tables with this backup. Data added after the backup will be removed. A safety backup of the current database will be created first. MySQL DDL is not transactional; failed restores attempt automatic rollback to the safety backup.</div>
            <p className="mt-3 break-words text-xs text-slate-500">{restoreFor.fileName}</p>
            <label htmlFor="restore-phrase" className="mt-4 block text-sm font-medium">Type <strong>RESTORE</strong> to confirm</label><input id="restore-phrase" value={restorePhrase} onChange={(e) => setRestorePhrase(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3" autoComplete="off" />
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setRestoreFor(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={busy || restorePhrase !== "RESTORE"} className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}{busy ? "Restoring…" : "Confirm restore"}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

