"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Lock, LockOpen, QrCode } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { invalidateFor } from "@/lib/query/keys";
import { toast } from "sonner";

type Settings = { autoBackupEnabled: boolean; autoBackupHour: number; retentionDays: number; publicRegistrationEnabled: boolean; lastBackup?: { id: string; fileName: string; createdAt: string; sizeBytes: number } | null };
type LockState = { locked: boolean; updatedByName?: string | null; updatedAt?: string | null };

export function BackupSettings() {
  const [settings, setSettings] = useState<Settings>({ autoBackupEnabled: false, autoBackupHour: 2, retentionDays: 30, publicRegistrationEnabled: true });
  const [busy, setBusy] = useState(false);
  const [lockState, setLockState] = useState<LockState | null>(null);
  const [lockBusy, setLockBusy] = useState(false);
  const [publicBusy, setPublicBusy] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => { void fetch("/api/settings").then((r) => r.json()).then((body) => setSettings((s) => ({ ...s, ...body }))).catch(() => {}); }, []);
  useEffect(() => { void fetch("/api/verification-lock").then((r) => r.json()).then((body) => setLockState({ locked: Boolean(body?.locked), updatedByName: body?.updatedByName ?? null, updatedAt: body?.updatedAt ?? null })).catch(() => {}); }, []);

  async function save() {
    setBusy(true);
    try {
      const response = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ autoBackupEnabled: settings.autoBackupEnabled, autoBackupHour: Number(settings.autoBackupHour), retentionDays: Number(settings.retentionDays) }) });
      if (!response.ok) throw new Error("Could not save settings.");
      toast.success("Backup settings saved.");
      await invalidateFor("user", queryClient);
    } catch { toast.error("Could not save settings."); }
    finally { setBusy(false); }
  }

  async function setLocked(next: boolean) {
    setLockBusy(true);
    try {
      const response = await fetch("/api/verification-lock", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locked: next }) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not update verification lock.");
      setLockState({ locked: Boolean(body.locked), updatedByName: body.updatedByName ?? null, updatedAt: body.updatedAt ?? null });
      toast.success(next ? "Verification locked." : "Verification unlocked.");
      await invalidateFor("verify", queryClient);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update verification lock."); }
    finally { setLockBusy(false); }
  }

  async function togglePublicRegistration(next: boolean) {
    setPublicBusy(true);
    try {
      const response = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ publicRegistrationEnabled: next }) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not update public self-registration.");
      setSettings((current) => ({ ...current, publicRegistrationEnabled: Boolean(body.publicRegistrationEnabled) }));
      toast.success(next ? "Public self-registration opened." : "Public self-registration closed.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update public self-registration."); }
    finally { setPublicBusy(false); }
  }

  const locked = Boolean(lockState?.locked);
  const publicEnabled = settings.publicRegistrationEnabled !== false;

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-1 py-2">
      <PageHeader eyebrow="Administration" title="Settings" description="Portal configuration, verification control and automatic database backup scheduling." meta={<><span>Server-local backup hour</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Protected storage</span></>} />

      <section aria-labelledby="verification-lock-title" className={`relative overflow-hidden rounded-[1.45rem] border p-5 shadow-[0_18px_45px_-30px_rgba(15,31,51,.38)] transition-all duration-300 ${locked ? "border-red-200 bg-gradient-to-r from-red-50 via-white to-sky-50" : "border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-sky-50"}`}>
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${locked ? "from-red-400 via-rose-500 to-red-400" : "from-emerald-400 via-teal-500 to-emerald-400"}`} aria-hidden="true" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.1rem] text-white shadow-lg ${locked ? "bg-gradient-to-br from-red-500 to-rose-600 shadow-red-500/35" : "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/35"}`} aria-hidden="true">
              {locked ? <Lock className="h-5 w-5" /> : <LockOpen className="h-5 w-5" />}
              <span className="pointer-events-none absolute inset-x-2 top-1.5 h-px rounded-full bg-white/70" />
            </span>
            <div className="min-w-0">
              <h2 id="verification-lock-title" className="text-base font-bold tracking-[-0.01em] text-slate-950">Verification lock <span className="ml-1 align-middle text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Super Admin</span></h2>
              <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
                {locked ? "Verification is locked. Officers cannot verify or reverse attendance, and event registrations stay pending." : "Verification is open. Officers can verify attendance, and on-site event registrations can be verified immediately."}
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-400">
                {!lockState ? "Loading verification lock…" : lockState.updatedAt ? `Last changed by ${lockState.updatedByName || "Super Admin"} · ${new Date(lockState.updatedAt).toLocaleString()}` : "No lock changes recorded yet."}
              </p>
            </div>
          </div>
          <button type="button" role="switch" aria-checked={locked} aria-label="Verification lock" disabled={!lockState || lockBusy} onClick={() => void setLocked(!locked)} className={`inline-flex min-h-12 w-full shrink-0 items-center justify-between gap-3 rounded-xl border bg-white px-3 py-2 text-xs font-bold shadow-sm transition hover:border-sky-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-100 disabled:opacity-60 sm:w-auto ${locked ? "border-red-200 text-red-700" : "border-emerald-200 text-emerald-700"}`}>
            {lockBusy || !lockState ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <span className={`h-3 w-3 rounded-full ${locked ? "bg-red-500 shadow-[0_0_0_4px_rgba(239,68,68,.14)]" : "bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.14)]"}`} aria-hidden="true" />}
            <span className={`relative h-7 w-12 shrink-0 rounded-full ${locked ? "bg-gradient-to-r from-red-400 to-red-500" : "bg-gradient-to-r from-emerald-400 to-teal-500"}`} aria-hidden="true"><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-md transition-transform ${locked ? "translate-x-5" : "translate-x-1"}`} /></span>
            <span>{!lockState ? "Loading" : locked ? "Locked" : "Unlocked"}</span>
          </button>
        </div>
      </section>

      <section aria-labelledby="public-registration-title" className={`relative overflow-hidden rounded-[1.45rem] border p-5 shadow-[0_18px_45px_-30px_rgba(15,31,51,.38)] transition-all duration-300 ${publicEnabled ? "border-sky-200 bg-gradient-to-r from-sky-50 via-white to-emerald-50" : "border-slate-200 bg-gradient-to-r from-slate-50 via-white to-sky-50"}`}>
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${publicEnabled ? "from-sky-400 via-blue-500 to-emerald-400" : "from-slate-300 via-slate-400 to-slate-300"}`} aria-hidden="true" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.1rem] text-white shadow-lg ${publicEnabled ? "bg-gradient-to-br from-sky-500 to-blue-600 shadow-sky-500/35" : "bg-gradient-to-br from-slate-500 to-slate-600 shadow-slate-500/30"}`} aria-hidden="true">
              <QrCode className="h-5 w-5" />
              <span className="pointer-events-none absolute inset-x-2 top-1.5 h-px rounded-full bg-white/70" />
            </span>
            <div className="min-w-0">
              <h2 id="public-registration-title" className="text-base font-bold tracking-[-0.01em] text-slate-950">Public self-registration</h2>
              <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
                {publicEnabled ? "Public registration is open. Anyone with the link or QR code can register themselves; new records arrive as Pending verification." : "Public registration is closed. The public link shows a closed message and rejects submissions."}
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-400">Share the link or QR code from <span className="font-semibold text-slate-500">Event registration → Share / QR</span>.</p>
            </div>
          </div>
          <button type="button" role="switch" aria-checked={publicEnabled} aria-label="Public self-registration" disabled={publicBusy} onClick={() => void togglePublicRegistration(!publicEnabled)} className={`inline-flex min-h-12 w-full shrink-0 items-center justify-between gap-3 rounded-xl border bg-white px-3 py-2 text-xs font-bold shadow-sm transition hover:border-sky-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-100 disabled:opacity-60 sm:w-auto ${publicEnabled ? "border-sky-200 text-sky-700" : "border-slate-200 text-slate-600"}`}>
            {publicBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <span className={`h-3 w-3 rounded-full ${publicEnabled ? "bg-sky-500 shadow-[0_0_0_4px_rgba(14,165,233,.14)]" : "bg-slate-400 shadow-[0_0_0_4px_rgba(148,163,184,.14)]"}`} aria-hidden="true" />}
            <span className={`relative h-7 w-12 shrink-0 rounded-full ${publicEnabled ? "bg-gradient-to-r from-sky-400 to-blue-500" : "bg-gradient-to-r from-slate-300 to-slate-400"}`} aria-hidden="true"><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-md transition-transform ${publicEnabled ? "translate-x-5" : "translate-x-1"}`} /></span>
            <span>{publicBusy ? "Saving" : publicEnabled ? "Open" : "Closed"}</span>
          </button>
        </div>
      </section>

      <div className="premium-card p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold"><span className="h-3 w-[2px] rounded-full bg-[var(--secondary)]" />Automatic daily backups</h2>
        <p className="mt-2 max-w-3xl text-[12px] leading-relaxed text-slate-500">Run `npm run scheduler`, or invoke `/api/cron/backup` hourly with `Authorization: Bearer $CRON_SECRET`. Daily hour uses server local time.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="flex min-h-11 items-center gap-3 rounded-xl border border-[var(--border)] bg-[#f7faff] p-3 text-sm font-medium"><input type="checkbox" checked={settings.autoBackupEnabled} onChange={(e) => setSettings({ ...settings, autoBackupEnabled: e.target.checked })} className="h-5 w-5 accent-[var(--secondary)]" />Enable daily backup</label>
          <label className="text-sm"><span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Backup hour</span><input type="number" min={0} max={23} value={settings.autoBackupHour} onChange={(e) => setSettings({ ...settings, autoBackupHour: Number(e.target.value) })} className="premium-input h-10 w-full px-3" /></label>
          <label className="text-sm"><span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Retention (days)</span><input type="number" min={1} max={3650} value={settings.retentionDays} onChange={(e) => setSettings({ ...settings, retentionDays: Number(e.target.value) })} className="premium-input h-10 w-full px-3" /></label>
        </div>
        <button type="button" onClick={() => void save()} disabled={busy} className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-[12px] font-semibold text-[var(--primary-foreground)] shadow-sm disabled:opacity-60">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}Save settings</button>
      </div>

      <div className="premium-card p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold"><span className="h-3 w-[2px] rounded-full bg-[var(--secondary)]" />Last backup</h2>
        {settings.lastBackup ? <p className="mt-2 text-sm text-slate-600">{settings.lastBackup.fileName} · {new Date(settings.lastBackup.createdAt).toLocaleString()}</p> : <p className="mt-2 text-sm text-slate-500">No completed backup recorded.</p>}
      </div>
    </div>
  );
}
