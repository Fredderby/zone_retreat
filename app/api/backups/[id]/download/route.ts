import { NextResponse } from "next/server";
import { backupDownloadName, readBackupFile } from "@/lib/backup/storage";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET(_req: Request, ctx: RouteContext<"/api/backups/[id]/download">) {
  try {
    const actor = await requirePermission("backups:write");
    const { id } = await ctx.params; const { record, buffer } = await readBackupFile(id); const fileName = backupDownloadName(record);
    await logAudit({ userId: actor.id, action: "BACKUP_DOWNLOADED", entityType: "BackupRecord", entityId: id, details: { fileName, sizeBytes: buffer.length } });
    return new NextResponse(new Uint8Array(buffer), { headers: { "Content-Type": "application/sql; charset=utf-8", "Content-Disposition": `attachment; filename="${fileName}"`, "Content-Length": String(buffer.length), "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 }); return NextResponse.json({ error: "Could not download backup" }, { status: 404 }); }
}
