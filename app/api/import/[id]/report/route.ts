import { readFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { recoverImportReport } from "@/lib/import/commit";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET(_req: Request, ctx: RouteContext<"/api/import/[id]/report">) {
  try {
    await requirePermission("import:write");
    const { id } = await ctx.params;
    const batch = await prisma.importBatch.findUnique({ where: { id }, select: { fileName: true } });
    if (!batch) return NextResponse.json({ error: "No error report available" }, { status: 404 });
    const reportPath = await recoverImportReport(id); if (!reportPath) return NextResponse.json({ error: "No error report available" }, { status: 404 });

    const reportsRoot = resolve(process.cwd(), "storage", "reports");
    const target = resolve(reportPath);
    if (!target.startsWith(reportsRoot + sep)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const bytes = await readFile(target);
    const downloadName = `${(batch.fileName ?? join("import", id)).replace(/\.[^.]+$/, "")}-error-report.xlsx`;
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${downloadName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not download error report" }, { status: 404 });
  }
}
