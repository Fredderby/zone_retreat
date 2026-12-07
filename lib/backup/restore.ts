import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import mysql, { type Connection } from "mysql2/promise";
import type { BackupRecord } from "@/generated/prisma/client";
import { logAudit } from "../audit";
import { prisma } from "../db";
import { getDatabaseUrl } from "../env";
import { restorePublicMessage, restoreReasonCode, safeLogError } from "../safe-error";
import { APPLICATION_TABLES, type BackupManifest } from "./dump";
import { backupsRoot, createBackup, readBackupRecord } from "./storage";

function sha256(value: Buffer | string): string { return createHash("sha256").update(value).digest("hex"); }
function quoteIdentifier(value: string): string { return `\`${value.replaceAll("`", "``")}\``; }

export function validateBackup(buffer: Buffer, manifest: BackupManifest): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!buffer.length) errors.push("Backup file is empty.");
  let sql = ""; try { sql = buffer.toString("utf8"); } catch { errors.push("Backup must be UTF-8 SQL."); }
  if (!sql.startsWith("-- RETREAT_BACKUP_V1")) errors.push("Missing RETREAT_BACKUP_V1 header.");
  if (!sql.includes("-- RETREAT_BACKUP_END")) errors.push("Missing backup completion marker.");
  if (!sql.includes("SET FOREIGN_KEY_CHECKS=0;")) errors.push("Missing foreign-key checks preamble.");
  if (sql.includes("\0")) errors.push("Backup contains NUL bytes.");

  if (sha256(buffer) !== manifest.sha256) errors.push("SHA-256 checksum does not match manifest.");
  if (manifest.version !== 1) errors.push("Unsupported backup version.");
  if (!Array.isArray(manifest.tables)) errors.push("Manifest table list is missing."); else {
    const names = new Set(manifest.tables.map((t) => t.name));
    for (const table of APPLICATION_TABLES) { if (!names.has(table)) errors.push(`Manifest missing table ${table}.`); if (!sql.includes(`CREATE TABLE \`${table}\``)) errors.push(`SQL missing CREATE TABLE for ${table}.`); }
    for (const table of manifest.tables) {
      if (!(APPLICATION_TABLES as readonly string[]).includes(table.name)) errors.push(`Unknown table ${table.name}.`);
      if (!Number.isInteger(table.rows) || table.rows < 0) errors.push(`Invalid row count for ${table.name}.`);
      if (table.rows > 0 && !sql.includes(`INSERT INTO \`${table.name}\``)) errors.push(`SQL missing inserts for ${table.name}.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

async function connection(): Promise<Connection> {
  const url = new URL(getDatabaseUrl());
  return mysql.createConnection({ host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: decodeURIComponent(url.pathname.slice(1)), charset: "utf8mb4", multipleStatements: true, dateStrings: true, timezone: "Z" });
}

async function tableCountsFromConnection(conn: Connection): Promise<Map<string, number>> { const counts = new Map<string, number>(); for (const table of APPLICATION_TABLES) { const [rows] = await conn.query(`SELECT COUNT(*) AS count FROM ${quoteIdentifier(table)}`); const packet = rows as unknown as { count: number | string }[]; counts.set(table, Number(packet[0]?.count ?? 0)); } return counts; }

async function executeDump(sql: string): Promise<void> { const conn = await connection(); try { await conn.query("SET FOREIGN_KEY_CHECKS=0"); await conn.query(sql); } finally { try { await conn.query("SET FOREIGN_KEY_CHECKS=1"); } catch { /* best effort */ } await conn.end(); } }

async function reinsertBackupRecord(record: BackupRecord): Promise<void> {
  await prisma.backupRecord.upsert({ where: { id: record.id }, create: record, update: {} });
}

export async function restoreBackup(id: string, actorId: string): Promise<void> {
  let rejectionLogged = false; const restoreStartedAt = new Date();
  try {
    const record = await readBackupRecord(id); if (record.status !== "COMPLETED") throw new Error("Only completed backups can be restored.");
    const target = record.path; const buffer = await readFile(target); let manifest: BackupManifest;
    try { manifest = JSON.parse(await readFile(`${target}.manifest.json`, "utf8")) as BackupManifest; } catch { throw new Error("Backup manifest is missing or invalid."); }
    const validation = validateBackup(buffer, manifest); if (record.checksumSha256 && record.checksumSha256 !== sha256(buffer)) validation.errors.push("BackupRecord checksum does not match stored backup bytes."); if (validation.errors.length) throw new Error(`Backup validation failed: ${validation.errors.join(" ")}`);

    await logAudit({ userId: actorId, action: "RESTORE_STARTED", entityType: "BackupRecord", entityId: id, details: { fileName: record.fileName, checksumSha256: record.checksumSha256 } });
    const safetyRecord = await createBackup("SAFETY", actorId);
    await logAudit({ userId: actorId, action: "RESTORE_SAFETY_BACKUP_CREATED", entityType: "BackupRecord", entityId: safetyRecord.id, details: { restoringBackupId: id, fileName: safetyRecord.fileName } });

    try {
      await executeDump(buffer.toString("utf8"));
      // Verify actual restored row counts against the immutable manifest.
      const conn = await connection(); let restoredCounts: Map<string, number>;
      try { restoredCounts = await tableCountsFromConnection(conn); } finally { await conn.end(); }
      for (const table of manifest.tables) { const actual = restoredCounts.get(table.name); if (actual !== table.rows) throw new Error(`Post-restore row count mismatch for ${table.name}: expected ${table.rows}, got ${actual ?? "unknown"}.`); }
      await reinsertBackupRecord(record); await reinsertBackupRecord(safetyRecord);
      // `executeDump` restores AuditLog itself; re-append the restoration trail after counts are verified.
      await logAudit({ userId: actorId, action: "RESTORE_STARTED", entityType: "BackupRecord", entityId: id, details: { fileName: record.fileName, checksumSha256: record.checksumSha256 }, createdAt: restoreStartedAt });
      await logAudit({ userId: actorId, action: "RESTORE_SAFETY_BACKUP_CREATED", entityType: "BackupRecord", entityId: safetyRecord.id, details: { restoringBackupId: id, fileName: safetyRecord.fileName }, createdAt: safetyRecord.createdAt });
      await logAudit({ userId: actorId, action: "BACKUP_CREATED", entityType: "BackupRecord", entityId: safetyRecord.id, details: { fileName: safetyRecord.fileName, sizeBytes: safetyRecord.sizeBytes, type: safetyRecord.type, checksumSha256: safetyRecord.checksumSha256 }, createdAt: safetyRecord.createdAt });
      await logAudit({ userId: actorId, action: "RESTORE_COMPLETED", entityType: "BackupRecord", entityId: id, details: { safetyBackupId: safetyRecord.id, checksumSha256: manifest.sha256 } });
    } catch (restoreError) {
      // Controlled rollback to the safety snapshot. MySQL DDL is not transactional; safety restore is required.
      const safetySql = await readFile(safetyRecord.path, "utf8"); await executeDump(safetySql); await reinsertBackupRecord(safetyRecord); await reinsertBackupRecord(record);
      await logAudit({ userId: actorId, action: "RESTORE_STARTED", entityType: "BackupRecord", entityId: id, details: { fileName: record.fileName }, createdAt: restoreStartedAt });
      await logAudit({ userId: actorId, action: "RESTORE_SAFETY_BACKUP_CREATED", entityType: "BackupRecord", entityId: safetyRecord.id, details: { restoringBackupId: id, fileName: safetyRecord.fileName }, createdAt: safetyRecord.createdAt });
      await logAudit({ userId: actorId, action: "BACKUP_CREATED", entityType: "BackupRecord", entityId: safetyRecord.id, details: { fileName: safetyRecord.fileName, sizeBytes: safetyRecord.sizeBytes, type: safetyRecord.type, checksumSha256: safetyRecord.checksumSha256 }, createdAt: safetyRecord.createdAt });
      console.error("RESTORE_FAILED", safeLogError(restoreError)); await logAudit({ userId: actorId, action: "RESTORE_FAILED", entityType: "BackupRecord", entityId: id, details: { error: "Restore failed; check server logs + SAFETY backup.", reasonCode: restoreReasonCode(restoreError), ...safeLogError(restoreError), safetyBackupId: safetyRecord.id, rolledBack: true } });
      rejectionLogged = true; throw restoreError;
    }
  } catch (error) {
    if (!rejectionLogged) { try { await logAudit({ userId: actorId, action: "RESTORE_REJECTED", entityType: "BackupRecord", entityId: id, details: { error: restorePublicMessage(error), reasonCode: restoreReasonCode(error), ...safeLogError(error) } }); } catch { /* logging must not hide original error */ } }
    throw error;
  }
}

// Referenced for operators/tests; no unrestricted path access is exposed.
export { backupsRoot };
