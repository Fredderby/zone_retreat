import { NextResponse } from "next/server";
import { z } from "zod";
import { restoreBackup } from "@/lib/backup/restore";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { restorePublicMessage, safeLogError } from "@/lib/safe-error";

const schema = z.object({ id: z.string().min(1), confirmation: z.literal("RESTORE") });

export async function POST(request: Request) {
  try {
    const actor = await requirePermission("backups:restore"); const parsed = schema.safeParse(await request.json().catch(() => ({}))); if (!parsed.success) return NextResponse.json({ error: "Type RESTORE to confirm. A valid backup ID is required." }, { status: 400 });
    await restoreBackup(parsed.data.id, actor.id); return NextResponse.json({ ok: true, safetyBackupCreated: true });
  } catch (error) { if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 }); console.error("RESTORE_REQUEST_FAILED", safeLogError(error)); return NextResponse.json({ error: restorePublicMessage(error) }, { status: 400 }); }
}
