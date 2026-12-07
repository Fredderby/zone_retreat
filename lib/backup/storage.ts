import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve, sep } from "node:path";
import type { BackupRecord, BackupType } from "@/generated/prisma/client";
import { logAudit } from "../audit";
import { prisma } from "../db";
import { safeLogError } from "../safe-error";
import { buildDump, type BackupManifest } from "./dump";

export const backupsRoot = resolve(process.cwd(), "storage", "backups");

function timestamp(): string { return new Date().toISOString().replace(/[:.]/g, "-"); }
function safeType(type: BackupType): string { return type.toLowerCase(); }

export async function createBackup(type: BackupType, actorId: string): Promise<BackupRecord> {
  const createdAt = new Date();
  const fileName = `${createdAt.toISOString().slice(0, 10)}-${timestamp()}-${safeType(type)}.sql`;
  const target = join(backupsRoot, fileName);
  let sizeBytes = 0; let checksumSha256: string | null = null; let manifest: BackupManifest | null = null;
  try {
    await mkdir(backupsRoot, { recursive: true });
    const built = await buildDump(); const buffer = Buffer.from(built.sql, "utf8"); sizeBytes = buffer.length; checksumSha256 = createHash("sha256").update(buffer).digest("hex");
    // buildDump's `manifest.sha256` hashes SQL text; BackupRecord checksum hashes actual UTF-8 file bytes (same bytes here).
    checksumSha256 = checksumSha256 || built.manifest.sha256; manifest = built.manifest;
    await writeFile(target, buffer, { flag: "wx" });
    await writeFile(`${target}.manifest.json`, JSON.stringify({ ...built.manifest, sha256: checksumSha256 }, null, 2), { flag: "wx" });
    const record = await prisma.backupRecord.create({ data: { fileName, path: target, sizeBytes, status: "COMPLETED", type, checksumSha256, createdById: actorId, createdAt } });
    await logAudit({ userId: actorId, action: "BACKUP_CREATED", entityType: "BackupRecord", entityId: record.id, details: { fileName, sizeBytes, type, checksumSha256 } });
    return record;
  } catch (error) {
    const diagnostic = safeLogError(error); let failed: BackupRecord | null = null; console.error("BACKUP_FAILED", diagnostic);
    try { failed = await prisma.backupRecord.create({ data: { fileName, path: target, sizeBytes, status: "FAILED", type, checksumSha256, createdById: actorId, createdAt, notes: "Backup failed; check server logs." } }); } catch { /* DB itself may be unavailable */ }
    try { await logAudit({ userId: actorId, action: "BACKUP_FAILED", entityType: "BackupRecord", entityId: failed?.id ?? null, details: { fileName, error: "Backup failed; check server logs.", ...diagnostic } }); } catch { /* preserve original error */ }
    throw error;
  }
}

export async function readBackupRecord(id: string): Promise<BackupRecord> { const record = await prisma.backupRecord.findUnique({ where: { id } }); if (!record) throw new Error("Backup not found"); return record; }
export async function listBackups(): Promise<BackupRecord[]> { return prisma.backupRecord.findMany({ orderBy: { createdAt: "desc" }, take: 500 }); }

export async function readBackupFile(id: string): Promise<{ record: BackupRecord; buffer: Buffer }> {
  const record = await readBackupRecord(id); if (record.status !== "COMPLETED") throw new Error("Backup is not complete");
  const root = backupsRoot; const target = resolve(record.path); if (!target.startsWith(root + sep)) throw new Error("Invalid backup location");
  const buffer = await readFile(target); return { record, buffer };
}

export function backupDownloadName(record: BackupRecord): string { return basename(record.fileName); }
