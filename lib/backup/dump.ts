import { createHash } from "node:crypto";
import mysql, { type Connection, type RowDataPacket } from "mysql2/promise";
import { getDatabaseUrl } from "../env";

export type BackupManifest = { version: 1; tables: { name: string; rows: number }[]; sha256: string; createdAt: string };
export type BuiltDump = { sql: string; manifest: BackupManifest };

export const APPLICATION_TABLES = [
  "User", "PasswordResetToken", "LoginAttempt", "Registration", "ImportBatch", "ImportedRow", "DuplicateReview",
  "VerificationEvent", "AuditLog", "BackupRecord", "AppSetting",
] as const;

const BATCH_SIZE = 500;

function sha256(value: string): string { return createHash("sha256").update(value).digest("hex"); }
function quoteIdentifier(value: string): string { return `\`${value.replaceAll("`", "``")}\``; }

export function escapeSqlValue(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "boolean") return value ? "1" : "0";
  if (value instanceof Date) { const s = value.toISOString().replace("T", " ").replace("Z", ""); return `'${s}'`; }
  if (Buffer.isBuffer(value)) return `X'${value.toString("hex")}'`;
  const raw = typeof value === "object" ? JSON.stringify(value) : String(value);
  // Reuse mysql2's server-compatible literal escaping (NUL, quotes, slashes, newlines, Ctrl-Z).
  return mysql.escape(raw);
}

export function renderInsertBatch(table: string, columns: string[], rows: Record<string, unknown>[], batchSize = BATCH_SIZE): string[] {
  if (!rows.length || !columns.length) return [];
  const statements: string[] = [];
  const columnSql = columns.map(quoteIdentifier).join(", ");
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const values = chunk.map((row) => `(${columns.map((col) => escapeSqlValue(row[col])).join(", ")})`).join(",\n");
    statements.push(`INSERT INTO ${quoteIdentifier(table)} (${columnSql}) VALUES\n${values};`);
  }
  return statements;
}

async function connection(): Promise<Connection> {
  const url = new URL(getDatabaseUrl());
  return mysql.createConnection({
    host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: decodeURIComponent(url.pathname.slice(1)),
    charset: "utf8mb4", multipleStatements: true, dateStrings: true, timezone: "Z",
  });
}

async function query<T extends RowDataPacket[]>(conn: Connection, sql: string, params: unknown[] = []): Promise<T> { const [rows] = await conn.query<T>(sql, params); return rows; }

export async function buildDump(): Promise<BuiltDump> {
  const conn = await connection();
  const chunks: string[] = ["-- RETREAT_BACKUP_V1", `-- Created: ${new Date().toISOString()}`, "SET NAMES utf8mb4;", "SET FOREIGN_KEY_CHECKS=0;", "SET UNIQUE_CHECKS=0;"];
  const tableCounts: { name: string; rows: number }[] = [];

  try {
    await conn.query("SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ");
    await conn.query("START TRANSACTION WITH CONSISTENT SNAPSHOT");
    const dbName = decodeURIComponent(new URL(getDatabaseUrl()).pathname.slice(1));
    for (const table of APPLICATION_TABLES) {
      const createRows = await query<(RowDataPacket & { "Create Table": string })[]>(conn, `SHOW CREATE TABLE ${quoteIdentifier(table)}`);
      const createTable = createRows[0]?.["Create Table"];
      if (!createTable) throw new Error(`Unable to read schema for table ${table}`);
      const columnRows = await query<(RowDataPacket & { COLUMN_NAME: string })[]>(
        conn, "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION", [dbName, table],
      );
      const columns = columnRows.map((r) => r.COLUMN_NAME);
      const countRows = await query<(RowDataPacket & { count: number | string })[]>(conn, `SELECT COUNT(*) AS count FROM ${quoteIdentifier(table)}`);
      const count = Number(countRows[0]?.count ?? 0);
      tableCounts.push({ name: table, rows: count });
      chunks.push(`DROP TABLE IF EXISTS ${quoteIdentifier(table)};`, `${createTable};`);

      for (let offset = 0; offset < count; offset += BATCH_SIZE) {
        const rows = await query<RowDataPacket[]>(conn, `SELECT * FROM ${quoteIdentifier(table)} LIMIT ${BATCH_SIZE} OFFSET ${offset}`);
        chunks.push(...renderInsertBatch(table, columns, rows));
      }
    }
    await conn.query("COMMIT");
  } catch (error) { await conn.query("ROLLBACK").catch(() => undefined); throw error; } finally { await conn.end(); }

  chunks.push("SET FOREIGN_KEY_CHECKS=1;", "SET UNIQUE_CHECKS=1;", "-- RETREAT_BACKUP_END");
  const sql = `${chunks.join("\n\n")}\n`;
  return { sql, manifest: { version: 1, tables: tableCounts, sha256: sha256(sql), createdAt: new Date().toISOString() } };
}
