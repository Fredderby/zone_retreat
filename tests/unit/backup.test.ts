import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { buildDump, escapeSqlValue, renderInsertBatch } from "../../lib/backup/dump";
import { prisma } from "../../lib/db";

const dbPassword = process.env.DB_PASSWORD ?? "";
const requiredTables = ["User", "PasswordResetToken", "LoginAttempt", "Registration", "ImportBatch", "ImportedRow", "DuplicateReview", "VerificationEvent", "AuditLog", "BackupRecord", "AppSetting"];

describe("logical MySQL backup", () => {
  it("escapes strings, quotes, newlines, backslashes, NUL, numbers, booleans and nulls", () => {
    expect(escapeSqlValue("O'Reilly\n\\x\0")).not.toContain("O'Reilly\n");
    expect(escapeSqlValue(null)).toBe("NULL"); expect(escapeSqlValue(true)).toBe("1"); expect(escapeSqlValue(42)).toBe("42");
    expect(escapeSqlValue("plain")).toBe("'plain'");
  });

  it("renders batched inserts with identifier quoting", () => { const statements = renderInsertBatch("Registration", ["id", "name"], [{ id: "1", name: "A'B" }, { id: "2", name: null }], 1); expect(statements).toHaveLength(2); expect(statements[0]).toContain("INSERT INTO `Registration`"); expect(statements[0]).toContain("A\\'B".replace("A\\'B", "A\\'B")); });

  it("builds complete schema + data dump without credentials, with checksum and per-table counts", async () => {
    // Remove any stale fixtures left by a previous timed-out run before creating a fresh one.
    await prisma.registration.deleteMany({ where: { OR: [{ id: { startsWith: "backup-test-" } }, { fullNameRaw: "Backup Test Only" }] } });
    const id = `backup-test-${randomUUID()}`;
    await prisma.registration.create({ data: { id, registrationCode: `B-${randomUUID().slice(0, 8)}`, normalizedName: id, fullNameRaw: "Backup Test Only", contactRaw: null } });
    try {
      const { sql, manifest } = await buildDump();
      expect(sql.startsWith("-- RETREAT_BACKUP_V1")).toBe(true); expect(sql).toContain("-- RETREAT_BACKUP_END");
      for (const table of requiredTables) expect(sql).toContain(`CREATE TABLE \`${table}\``);
      expect(sql).toContain("INSERT INTO `Registration`");
      expect(sql).not.toContain("DB_PASSWORD"); expect(sql).not.toContain("mysql://"); if (dbPassword && dbPassword.length >= 12) expect(sql.includes(dbPassword)).toBe(false);
      expect(JSON.stringify(manifest)).not.toContain("DB_PASSWORD"); if (dbPassword && dbPassword.length >= 12) expect(JSON.stringify(manifest).includes(dbPassword)).toBe(false);
      expect(manifest.version).toBe(1); expect(manifest.sha256).toMatch(/^[a-f0-9]{64}$/); expect(manifest.tables.find((t) => t.name === "Registration")?.rows).toBeGreaterThan(0); expect(manifest.tables.find((t) => t.name === "Registration")?.rows).toBe(await prisma.registration.count());
    } finally { await prisma.registration.deleteMany({ where: { id } }); }
  }, 180_000);
});

afterAll(async () => {
  await prisma.registration.deleteMany({ where: { OR: [{ id: { startsWith: "backup-test-" } }, { fullNameRaw: "Backup Test Only" }] } });
  await prisma.$disconnect();
});
