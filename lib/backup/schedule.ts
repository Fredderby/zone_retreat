import { unlink } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { prisma } from "../db";
import { logAudit } from "../audit";
import { createBackup, backupsRoot } from "./storage";

function settingValue(raw: string | null | undefined): unknown { if (!raw) return null; try { return JSON.parse(raw); } catch { return raw; } }
async function getSetting(key: string, fallback: unknown): Promise<unknown> { const row = await prisma.appSetting.findUnique({ where: { key } }); return row ? settingValue(row.valueJson) : fallback; }

export async function runScheduledBackup(): Promise<void> { return runScheduledBackupInternal(false); }

export async function runScheduledBackupInternal(force: boolean): Promise<void> {
  const enabled = force || (await getSetting("autoBackupEnabled", false)) === true; if (!enabled) return;
  const superAdmin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN", active: true }, orderBy: { createdAt: "asc" }, select: { id: true } }); if (!superAdmin) throw new Error("No active SUPER_ADMIN available for scheduled backup.");
  await createBackup("AUTO", superAdmin.id); await pruneOldAutomaticBackups(Number(await getSetting("retentionDays", 30)) || 30, superAdmin.id);
}

async function pruneOldAutomaticBackups(retentionDays: number, actorId: string): Promise<void> {
  if (!Number.isFinite(retentionDays) || retentionDays < 1) return; const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000); const old = await prisma.backupRecord.findMany({ where: { type: "AUTO", status: "COMPLETED", createdAt: { lt: cutoff } } });
  for (const backup of old) {
    const target = resolve(backup.path); if (target.startsWith(backupsRoot + sep)) { await unlink(target).catch(() => undefined); await unlink(`${target}.manifest.json`).catch(() => undefined); }
    await prisma.backupRecord.delete({ where: { id: backup.id } }); await logAudit({ userId: actorId, action: "BACKUP_RETENTION_PRUNED", entityType: "BackupRecord", entityId: backup.id, details: { fileName: backup.fileName, retentionDays } });
  }
}

export async function scheduledBackupDue(now = new Date()): Promise<boolean> { if ((await getSetting("autoBackupEnabled", false)) !== true) return false; const hour = Math.min(23, Math.max(0, Number(await getSetting("autoBackupHour", 2)) || 0)); return now.getHours() === hour; }
