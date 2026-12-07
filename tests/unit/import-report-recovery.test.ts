import { randomUUID } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import * as XLSX from "xlsx";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../../lib/db";
import { commitImport } from "../../lib/import/commit";

const createdIds: { batches: string[]; users: string[]; reports: string[] } = { batches: [], users: [], reports: [] };

afterAll(async () => {
  for (const batch of createdIds.batches) await prisma.importBatch.deleteMany({ where: { id: batch } });
  for (const user of createdIds.users) await prisma.user.deleteMany({ where: { id: user } });
  for (const report of createdIds.reports) await rm(report, { force: true });
});

describe("completed import error-report recovery", () => {
  it("creates a missing report from stored rows without re-importing registrations", async () => {
    const id = `report-recovery-${randomUUID()}`; const userId = `report-user-${randomUUID()}`; const run = randomUUID();
    createdIds.batches.push(id); createdIds.users.push(userId);
    await prisma.user.create({ data: { id: userId, email: `report-recovery-${run}@example.com`, name: "Report Test", passwordHash: "not-a-login-secret", role: "SUPER_ADMIN" } });
    await prisma.importBatch.create({ data: { id, fileName: "recover.xlsx", fileHash: run.replace(/-/g, "").padEnd(64, "0").slice(0, 64), fileSize: 1, originalPath: "definitely-not-read-original.xlsx", uploadedById: userId, totalRows: 1, possibleDuplicates: 1, status: "COMPLETED", errorReportPath: null } });
    await prisma.importedRow.create({ data: { batchId: id, sourceRowIndex: 0, rawJson: "{}", outcome: "HELD_FOR_REVIEW" } });
    await prisma.duplicateReview.create({ data: { batchId: id, sourceRowIndex: 0, type: "SAME_CONTACT_DIFF_NAME", candidateJson: "{}" } });

    const registrationCountBefore = await prisma.registration.count();
    const summary = await commitImport(id, userId);
    const batch = await prisma.importBatch.findUniqueOrThrow({ where: { id } });
    if (batch.errorReportPath) createdIds.reports.push(batch.errorReportPath);

    expect(summary.possibleDuplicates).toBe(1);
    expect(batch.errorReportPath).toBeTruthy();
    expect(batch.errorReportPath?.endsWith("-error-report.xlsx")).toBe(true);
    const output = XLSX.read(await readFile(batch.errorReportPath!), { type: "buffer" });
    const sheet = output.Sheets[output.SheetNames[0]]; const report = XLSX.utils.sheet_to_json<{ Field: string; Message: string }>(sheet);
    expect(report.some((row) => row.Field === "SAME_CONTACT_DIFF_NAME" && row.Message.includes("review"))).toBe(true);
    expect(await prisma.registration.count()).toBe(registrationCountBefore);
  });

  it("regenerates when non-null errorReportPath points to removed XLSX without re-importing", async () => {
    const id = `report-stale-${randomUUID()}`; const userId = `report-user-${randomUUID()}`; const run = randomUUID(); const reportPath = join(process.cwd(), "storage", "reports", `${id}-error-report.xlsx`); createdIds.batches.push(id); createdIds.users.push(userId); createdIds.reports.push(reportPath); await rm(reportPath, { force: true });
    await prisma.user.create({ data: { id: userId, email: `report-stale-${run}@example.com`, name: "Report Test", passwordHash: "not-a-login-secret", role: "SUPER_ADMIN" } });
    await prisma.importBatch.create({ data: { id, fileName: "recover-stale.xlsx", fileHash: run.replace(/-/g, "").padEnd(64, "0").slice(0, 64), fileSize: 1, originalPath: "definitely-not-read-original.xlsx", uploadedById: userId, totalRows: 1, possibleDuplicates: 1, status: "COMPLETED", errorReportPath: reportPath } });
    await prisma.importedRow.create({ data: { batchId: id, sourceRowIndex: 0, rawJson: "{}", outcome: "HELD_FOR_REVIEW" } }); await prisma.duplicateReview.create({ data: { batchId: id, sourceRowIndex: 0, type: "SAME_CONTACT_DIFF_NAME", candidateJson: "{}" } });
    const registrationCountBefore = await prisma.registration.count(); await commitImport(id, userId); const batch = await prisma.importBatch.findUniqueOrThrow({ where: { id } }); expect(batch.errorReportPath).toBe(reportPath); const output = XLSX.read(await readFile(reportPath), { type: "buffer" }); expect(output.SheetNames[0]).toBe("Import report"); expect(await prisma.registration.count()).toBe(registrationCountBefore); expect(await prisma.duplicateReview.count({ where: { batchId: id, status: "PENDING" } })).toBe(1);
  });
});
