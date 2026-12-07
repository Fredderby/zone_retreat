import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { InvalidWorkbookError, parseWorkbook } from "@/lib/import/parse";
import { validateRows } from "@/lib/import/validate";
import { FIELD_KEYS } from "@/lib/normalize";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const uploadsDir = join(process.cwd(), "storage", "uploads");

export async function POST(request: Request) {
  try {
    const actor = await requirePermission("import:write");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    if (file.size === 0) return NextResponse.json({ error: "The uploaded file is empty" }, { status: 400 });
    if (file.size > MAX_FILE_BYTES) return NextResponse.json({ error: "Maximum upload size is 10 MB" }, { status: 413 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = parseWorkbook(buffer, file.name); // throws InvalidWorkbookError
    const validation = validateRows(parsed.rows);
    const invalidCount = validation.filter((v) => v.errors.length).length;

    let batch = await prisma.importBatch.findUnique({ where: { fileHash: parsed.fileHash } });
    if (!batch) {
      await mkdir(uploadsDir, { recursive: true });
      const ext = extname(file.name).toLowerCase() || ".xlsx";
      const originalPath = join(uploadsDir, `${parsed.fileHash}${ext}`);
      await writeFile(originalPath, buffer, { flag: "wx" }).catch(async () => { /* already stored */ });
      batch = await prisma.importBatch.create({
        data: {
          fileName: file.name.slice(0, 255),
          fileHash: parsed.fileHash,
          fileSize: buffer.length,
          originalPath,
          uploadedById: actor.id,
          totalRows: parsed.totalRows,
          invalidCount,
        },
      });
      await logAudit({ userId: actor.id, action: "IMPORT_PREVIEW", entityType: "ImportBatch", entityId: batch.id, details: { fileName: file.name, totalRows: parsed.totalRows } });
    }

    return NextResponse.json({
      previewToken: batch.id,
      preview: parsed.rows.slice(0, 10),
      mappedColumns: FIELD_KEYS,
      headers: parsed.headers,
      sheetName: parsed.sheetName,
      totalRows: parsed.totalRows,
      validationCounts: { totalRows: parsed.totalRows, validRows: parsed.totalRows - invalidCount, invalidRows: invalidCount },
      validationErrors: validation.filter((v) => v.errors.length),
      fileHash: parsed.fileHash,
      alreadyImported: batch.status === "COMPLETED",
    });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    if (error instanceof InvalidWorkbookError) return NextResponse.json({ error: error.message, code: error.code }, { status: 400 });
    return NextResponse.json({ error: "Could not read this file. No records were imported." }, { status: 400 });
  }
}
