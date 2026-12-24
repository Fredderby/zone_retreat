import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join, resolve, sep } from "node:path";
import * as XLSX from "xlsx";
import type { Prisma } from "@/generated/prisma/client";
import { logAudit } from "../audit";
import { prisma } from "../db";
import { safeLogError } from "../safe-error";
import { classifyTristate, FIELD_KEYS, normalizeAgeGroup, normalizeName, normalizePhone, parseTimestamp, type FieldKey } from "../normalize";
import { toProperName } from "../names";
import { addInserted, classifyRow, emptyDuplicateIndex, phoneHash, toNormalizedRow } from "./detect";
import { InvalidWorkbookError, parseWorkbook, type RawRow } from "./parse";
import { validateRows } from "./validate";

export type ImportSummary = {
  batchId: string;
  totalRows: number;
  imported: number;
  exactDuplicates: number;
  possibleDuplicates: number;
  invalid: number;
  importedAt: string;
  administrator: string;
};

export type ScanSummary = {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  exactDuplicates: number;
  possibleDuplicates: number;
  likelyNew: number;
};

type ReportRow = { index: number; kind: string; errors: string[] };

type Batch = NonNullable<Awaited<ReturnType<typeof prisma.importBatch.findUnique>>>;

const reportsDir = join(process.cwd(), "storage", "reports");

function rawOriginal(value: string | undefined): string { return value ?? ""; }

function normalizedCategory(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function classifyYesNo(value: string | undefined): "YES" | "NO" | "UNKNOWN" {
  const v = value?.trim().toLowerCase() ?? "";
  if (!v) return "UNKNOWN";
  if (v === "yes" || v.startsWith("yes ") || v === "y") return "YES";
  if (v === "no" || v.startsWith("no ") || v === "n") return "NO";
  return "UNKNOWN";
}

function normalizeGender(value: string | undefined): Prisma.RegistrationCreateManyInput["gender"] {
  const v = value?.trim().toLowerCase() ?? "";
  if (v === "male" || v === "m") return "MALE";
  if (v === "female" || v === "f") return "FEMALE";
  return "UNKNOWN";
}

function normalizeChurchStatus(value: string | undefined): Prisma.RegistrationCreateManyInput["churchStatus"] {
  const v = value?.trim().toLowerCase() ?? "";
  if (!v) return "UNKNOWN";
  if (v.includes("pastor") || v.includes("minister")) return "PASTOR_MINISTER";
  if (v.includes("church worker") || v.includes("worker")) return "CHURCH_WORKER";
  return "OTHER";
}

// Newer forms collect "Select your category" (Adult/Youth/Children) separately from
// "Enter your role in the Church" (Pastor/Member/Usher). When the category column
// maps to churchStatus, fall back to the role column for the meaningful role status.
function resolveChurchStatus(raw: Record<FieldKey, string>): Prisma.RegistrationCreateManyInput["churchStatus"] {
  const fromStatus = normalizeChurchStatus(raw.churchStatus);
  if (fromStatus === "PASTOR_MINISTER" || fromStatus === "CHURCH_WORKER") return fromStatus;
  const fromRole = normalizeChurchStatus(raw.departmentUnit);
  if (fromRole === "PASTOR_MINISTER" || fromRole === "CHURCH_WORKER") return fromRole;
  return fromStatus;
}

function dietaryStatus(flagValue: string | undefined, detailsValue: string | undefined): Prisma.RegistrationCreateManyInput["allergiesStatus"] {
  const flag = flagValue?.trim().toLowerCase() ?? "";
  if (flag === "no") return "NONE_REPORTED";
  if (flag === "yes") return "REPORTED";
  if (flag) return classifyTristate(flagValue);
  if (detailsValue?.trim() && classifyTristate(detailsValue) === "REPORTED") return "REPORTED";
  return "UNKNOWN";
}

function countValue(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const match = value.match(/\d+/);
  return match ? Number(match[0]) : null;
}

function invalidMessages(value: string | null): string[] {
  if (!value) return ["Invalid row"];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed)) {
      const messages = parsed.map((item) => typeof item === "string" ? item : typeof item === "object" && item !== null && "message" in item && typeof item.message === "string" ? item.message : "").filter(Boolean);
      if (messages.length) return messages;
    }
  } catch { /* safely retain a generic report message for malformed stored diagnostics */ }
  return ["Invalid row"];
}

export function buildRegistration(
  raw: Record<FieldKey, string>,
  sourceRowIndex: number,
  batchId: string,
  actorId: string,
): Prisma.RegistrationCreateManyInput {
  const fullNameRaw = toProperName(raw.fullName ?? "");
  const contactRaw = raw.contactNumber ?? "";
  const whatsappRaw = raw.whatsappNumber ?? "";
  const normalizedPhone = normalizePhone(contactRaw);
  const normalizedName = normalizeName(fullNameRaw);
  const hasDependants = classifyYesNo(raw.hasDependants);
  const attendanceModeRaw = raw.attendanceMode ?? "";
  const attendanceAnswer = classifyYesNo(raw.attendanceMode);
  const partialDays = raw.partialAttendanceDays ?? "";
  const attendanceMode =
    attendanceAnswer === "YES"
      ? "FULL"
      : attendanceAnswer === "NO" || partialDays.trim() || attendanceModeRaw.toLowerCase().includes("partial") || (raw.intention ?? "").trim().toLowerCase().startsWith("partial")
        ? "PARTIAL"
        : attendanceModeRaw.toLowerCase().includes("full")
          ? "FULL"
          : "UNKNOWN";

  return {
    id: randomUUID(),
    registrationCode: `DR26-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`,
    submittedAtRaw: rawOriginal(raw.timestamp),
    submittedAt: raw.timestamp ? (parseTimestamp(raw.timestamp) ?? null) : null,
    email: rawOriginal(raw.email),
    fullNameRaw,
    normalizedName,
    genderRaw: rawOriginal(raw.gender),
    gender: normalizeGender(raw.gender),
    ageGroupRaw: rawOriginal(raw.ageGroup),
    ageGroup: raw.ageGroup ? normalizeAgeGroup(raw.ageGroup) : null,
    contactRaw: rawOriginal(contactRaw),
    normalizedPhone,
    phoneHash: normalizedPhone ? phoneHash(normalizedPhone) : null,
    whatsappRaw: rawOriginal(whatsappRaw),
    normalizedWhatsapp: normalizePhone(whatsappRaw),
    residentialArea: rawOriginal(raw.residentialArea),
    localAssemblyRaw: rawOriginal(raw.localAssembly),
    normalizedLocalAssembly: normalizedCategory(raw.localAssembly),
    districtRaw: rawOriginal(raw.district),
    normalizedDistrict: normalizedCategory(raw.district),
    regionGroupRaw: rawOriginal(raw.regionGroup),
    normalizedRegionGroup: normalizedCategory(raw.regionGroup),
    departmentUnit: rawOriginal(raw.departmentUnit),
    churchStatusRaw: rawOriginal(raw.churchStatus),
    churchStatus: resolveChurchStatus(raw),
    intentionRaw: rawOriginal(raw.intention),
    intention: classifyYesNo(raw.intention) === "YES" || (raw.intention ?? "").trim().toLowerCase().startsWith("partial") ? "YES" : classifyYesNo(raw.intention) === "NO" ? "NO" : "UNKNOWN",
    attendanceModeRaw: rawOriginal(raw.attendanceMode),
    attendanceMode,
    partialAttendanceDays: rawOriginal(partialDays),
    hasDependantsRaw: rawOriginal(raw.hasDependants),
    hasDependants,
    dependantsCount: hasDependants === "NO" ? 0 : countValue(raw.dependantsCount),
    allergiesRaw: rawOriginal(raw.allergies),
    allergiesStatus: dietaryStatus(raw.allergies, raw.allergensSpecified),
    allergensSpecified: rawOriginal(raw.allergensSpecified),
    avoidancesRaw: rawOriginal(raw.avoidances),
    avoidanceStatus: dietaryStatus(raw.avoidances, raw.avoidances), // `N/A` remains UNKNOWN unless `No` is explicit
    avoidancesSpecified: rawOriginal(raw.avoidances),
    accommodationRaw: rawOriginal(raw.accommodation),
    accommodationStatus: dietaryStatus(raw.accommodation, raw.accommodationDetails),
    accommodationDetails: rawOriginal(raw.accommodationDetails),
    assistanceRaw: rawOriginal(raw.assistance),
    assistanceStatus: dietaryStatus(raw.assistance, raw.assistanceDetails),
    assistanceDetails: rawOriginal(raw.assistanceDetails),
    verificationStatus: "UNVERIFIED",
    source: "IMPORT",
    importBatchId: batchId,
    sourceRowIndex,
    createdById: actorId,
    updatedById: actorId,
  };
}

async function readBatchRows(batch: Batch): Promise<RawRow[]> {
  const buffer = await readFile(batch.originalPath);
  const parsed = parseWorkbook(buffer, batch.fileName);
  return parsed.rows;
}

function buildIndex(registrations: { id: string; normalizedName: string; normalizedPhone: string | null }[]) {
  const index = emptyDuplicateIndex();
  for (const reg of registrations) addInserted(index, reg.normalizedName, reg.normalizedPhone, reg.id);
  return index;
}

async function scanRows(batch: Batch): Promise<{ scan: ScanSummary; rows: RawRow[]; validationErrors: { index: number; errors: string[] }[] }> {
  const rows = await readBatchRows(batch);
  const validationErrors = validateRows(rows).filter((v) => v.errors.length);
  const invalidIndexes = new Set(validationErrors.map((v) => v.index));
  const index = buildIndex(await prisma.registration.findMany({ select: { id: true, normalizedName: true, normalizedPhone: true } }));

  let exactDuplicates = 0;
  let possibleDuplicates = 0;
  let inserted = 0;
  for (const row of rows) {
    if (invalidIndexes.has(row.index)) continue;
    const candidate = toNormalizedRow(row.values, row.index);
    const classification = classifyRow(candidate, index);
    if (classification.outcome === "INSERT") {
      inserted += 1;
      addInserted(index, candidate.normalizedName, candidate.normalizedPhone, `scan-${row.index}`);
    } else if (classification.outcome === "EXACT_DUPLICATE") exactDuplicates += 1;
    else possibleDuplicates += 1;
  }

  return {
    rows,
    validationErrors,
    scan: { totalRows: rows.length, validRows: rows.length - validationErrors.length, invalidRows: validationErrors.length, exactDuplicates, possibleDuplicates, likelyNew: inserted },
  };
}

export async function scanImport(batchId: string): Promise<ScanSummary> {
  const batch = await prisma.importBatch.findUnique({ where: { id: batchId } });
  if (!batch) throw new Error("Import batch not found");
  const { scan } = await scanRows(batch);
  return scan;
}

async function writeErrorReport(
  batchId: string,
  importedRows: ReportRow[],
): Promise<string | null> {
  if (!importedRows.length) return null;
  await mkdir(reportsDir, { recursive: true });
  const reportPath = join(reportsDir, `${batchId}-error-report.xlsx`);
  const sheet = XLSX.utils.json_to_sheet(importedRows.map((r) => ({ Row: r.index, Field: r.kind, Message: r.errors.join("; ") })));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Import report");
  const output = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  await writeFile(reportPath, output);
  return reportPath;
}

async function reportFileExists(targetPath: string): Promise<boolean> {
  const root = resolve(reportsDir); const target = resolve(targetPath);
  if (!target.startsWith(root + sep)) return false;
  try { await access(target); return true; } catch { return false; }
}

async function recoverCompletedImportReport(batch: Batch, tx: Prisma.TransactionClient): Promise<string | null> {
  const batchId = batch.id;
  const storedRows = await tx.importedRow.findMany({ where: { batchId } });
  const storedReviews = await tx.duplicateReview.findMany({ where: { batchId } });
  const reviewTypes = new Map(storedReviews.map((review) => [review.sourceRowIndex, review.type]));
  const completedReportRows: ReportRow[] = [];
  for (const row of storedRows) {
    if (row.outcome === "INVALID") completedReportRows.push({ index: row.sourceRowIndex, kind: "INVALID", errors: invalidMessages(row.errorsJson) });
    if (row.outcome === "EXACT_DUPLICATE") completedReportRows.push({ index: row.sourceRowIndex, kind: "EXACT_DUPLICATE", errors: ["Matching registration already exists; skipped without overwriting."] });
    if (row.outcome === "HELD_FOR_REVIEW") completedReportRows.push({ index: row.sourceRowIndex, kind: reviewTypes.get(row.sourceRowIndex) ?? "SAME_CONTACT_DIFF_NAME", errors: ["Flagged for administrator review; not inserted."] });
  }

  let errorReportPath: string | null = null;
  try { errorReportPath = await writeErrorReport(batchId, completedReportRows); } catch (reportError) { console.error("REPORT_WRITE_ERROR", safeLogError(reportError)); }
  if (errorReportPath) await tx.importBatch.update({ where: { id: batchId }, data: { errorReportPath } });
  return errorReportPath;
}

export async function recoverImportReport(batchId: string): Promise<string | null> { return ensureImportReport(batchId); }

export async function ensureImportReport(batchId: string): Promise<string | null> {
  return prisma.$transaction(async (tx) => {
    const batch = await tx.importBatch.findUnique({ where: { id: batchId } }); if (!batch || batch.status !== "COMPLETED") return null;
    if (batch.errorReportPath && await reportFileExists(batch.errorReportPath)) return batch.errorReportPath;
    return recoverCompletedImportReport(batch, tx);
  }, { timeout: 30_000, maxWait: 10_000 });
}

export async function commitImport(batchId: string, actorId: string): Promise<ImportSummary> {
  try {
    return await commitImportInner(batchId, actorId);
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      const batch = await prisma.importBatch.findUnique({ where: { id: batchId } });
      if (batch?.status === "COMPLETED") return summaryFromBatch(batch, actorId);
      throw new Error("This import conflicts with another simultaneous import. No records were added; please retry.");
    }
    throw error;
  }
}

async function commitImportInner(batchId: string, actorId: string): Promise<ImportSummary> {
  const actor = await prisma.user.findUnique({ where: { id: actorId }, select: { name: true } });
  const administrator = actor?.name ?? "Unknown administrator";

  return prisma.$transaction(
    async (tx) => {
      const batch = await tx.importBatch.findUnique({ where: { id: batchId } });
      if (!batch) throw new Error("Import batch not found");
      if (batch.status === "COMPLETED") {
        if (batch.errorReportPath && await reportFileExists(batch.errorReportPath)) return summaryFromBatch(batch, actorId, administrator);
        await recoverCompletedImportReport(batch, tx); return summaryFromBatch(batch, actorId, administrator);
      }

      const rows = await readBatchRows(batch);
      const validationErrors = validateRows(rows).filter((v) => v.errors.length);
      const invalidIndexes = new Set(validationErrors.map((v) => v.index));
      const invalidDetail = new Map<number, string[]>();
      for (const v of validationErrors) invalidDetail.set(v.index, v.errors);

      const existing = await tx.registration.findMany({ select: { id: true, normalizedName: true, normalizedPhone: true } });
      const index = buildIndex(existing);

      const registrationInserts: Prisma.RegistrationCreateManyInput[] = [];
      const importedRows: Prisma.ImportedRowCreateManyInput[] = [];
      const reviews: Prisma.DuplicateReviewCreateManyInput[] = [];
      const reportRows: ReportRow[] = [];
      let importedCount = 0;
      let exactDuplicates = 0;
      let possibleDuplicates = 0;

      for (const row of rows) {
        const rawJson = JSON.stringify(row.values);
        if (invalidIndexes.has(row.index)) {
          const errors = invalidDetail.get(row.index) ?? ["Invalid row"];
          importedRows.push({ batchId, sourceRowIndex: row.index, rawJson, outcome: "INVALID", errorsJson: JSON.stringify(errors.map((message) => ({ message }))) });
          reportRows.push({ index: row.index, kind: "INVALID", errors });
          continue;
        }

        const candidate = toNormalizedRow(row.values, row.index);
        const classification = classifyRow(candidate, index);

        if (classification.outcome === "INSERT") {
          const registration = buildRegistration(row.values, row.index, batchId, actorId);
          registrationInserts.push(registration);
          importedRows.push({ batchId, sourceRowIndex: row.index, rawJson, outcome: "IMPORTED", registrationId: registration.id as string });
          addInserted(index, candidate.normalizedName, candidate.normalizedPhone, registration.id as string);
          importedCount += 1;
        } else if (classification.outcome === "EXACT_DUPLICATE") {
          importedRows.push({ batchId, sourceRowIndex: row.index, rawJson, outcome: "EXACT_DUPLICATE" });
          reportRows.push({ index: row.index, kind: "EXACT_DUPLICATE", errors: ["Matching registration already exists; skipped without overwriting."] });
          exactDuplicates += 1;
        } else {
          const reviewType = classification.reviewType ?? "SAME_CONTACT_DIFF_NAME";
          importedRows.push({ batchId, sourceRowIndex: row.index, rawJson, outcome: "HELD_FOR_REVIEW" });
          reviews.push({
            batchId,
            sourceRowIndex: row.index,
            type: reviewType,
            candidateJson: JSON.stringify({ values: row.values, normalizedName: candidate.normalizedName, normalizedPhone: candidate.normalizedPhone }),
            existingRegistrationId: classification.existingRegistrationId ?? null,
          });
          reportRows.push({ index: row.index, kind: reviewType, errors: ["Flagged for administrator review; not inserted."] });
          possibleDuplicates += 1;
        }
      }

      if (registrationInserts.length) await tx.registration.createMany({ data: registrationInserts });
      if (importedRows.length) await tx.importedRow.createMany({ data: importedRows });
      if (reviews.length) await tx.duplicateReview.createMany({ data: reviews });

      // Report writing is best-effort but must not corrupt DB insertion on filesystem hiccups.
      let errorReportPath: string | null = null;
      try { errorReportPath = await writeErrorReport(batchId, reportRows); } catch (reportError) { console.error("REPORT_WRITE_ERROR", safeLogError(reportError)); errorReportPath = null; }

      await tx.importBatch.update({
        where: { id: batchId },
        data: {
          totalRows: rows.length,
          importedCount,
          exactDuplicates,
          possibleDuplicates,
          invalidCount: validationErrors.length,
          status: "COMPLETED",
          errorReportPath,
        },
      });
      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: "REGISTRATION_IMPORT",
          entityType: "ImportBatch",
          entityId: batchId,
          detailsJson: JSON.stringify({ totalRows: rows.length, importedCount, exactDuplicates, possibleDuplicates, invalid: validationErrors.length }),
        },
      });

      return {
        batchId,
        totalRows: rows.length,
        imported: importedCount,
        exactDuplicates,
        possibleDuplicates,
        invalid: validationErrors.length,
        importedAt: new Date().toISOString(),
        administrator,
      };
    },
    { timeout: 120_000, maxWait: 30_000 },
  );
}

function summaryFromBatch(batch: Batch, actorId: string, administrator?: string): ImportSummary {
  return {
    batchId: batch.id,
    totalRows: batch.totalRows,
    imported: batch.importedCount,
    exactDuplicates: batch.exactDuplicates,
    possibleDuplicates: batch.possibleDuplicates,
    invalid: batch.invalidCount,
    importedAt: batch.uploadedAt.toISOString(),
    administrator: administrator ?? "Unknown administrator",
  };
}

// Re-export to keep downstream imports simple.
export { FIELD_KEYS, InvalidWorkbookError };
