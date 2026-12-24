import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { isPublicRegistrationEnabled, setPublicRegistrationEnabled } from "@/lib/public-registration";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

async function read(key: string, fallback: unknown) { const row = await prisma.appSetting.findUnique({ where: { key } }); if (!row) return fallback; try { return JSON.parse(row.valueJson) as unknown; } catch { return row.valueJson; } }
async function write(key: string, value: unknown, actorId: string) { await prisma.appSetting.upsert({ where: { key }, create: { key, valueJson: JSON.stringify(value), updatedById: actorId }, update: { valueJson: JSON.stringify(value), updatedById: actorId } }); }

const updateSchema = z.object({
  autoBackupEnabled: z.boolean().optional(),
  autoBackupHour: z.number().int().min(0).max(23).optional(),
  retentionDays: z.number().int().min(1).max(3650).optional(),
  publicRegistrationEnabled: z.boolean().optional(),
});

export async function GET() {
  try {
    await requirePermission("settings:write");
    return NextResponse.json({
      autoBackupEnabled: await read("autoBackupEnabled", false),
      autoBackupHour: await read("autoBackupHour", 2),
      retentionDays: await read("retentionDays", 30),
      publicRegistrationEnabled: await isPublicRegistrationEnabled(),
      lastBackup: await prisma.backupRecord.findFirst({ where: { status: "COMPLETED" }, orderBy: { createdAt: "desc" }, select: { id: true, fileName: true, createdAt: true, sizeBytes: true } }),
    });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load settings" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requirePermission("settings:write");
    const parsed = updateSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
    const before = {
      autoBackupEnabled: await read("autoBackupEnabled", false),
      autoBackupHour: await read("autoBackupHour", 2),
      retentionDays: await read("retentionDays", 30),
      publicRegistrationEnabled: await isPublicRegistrationEnabled(),
    };
    for (const [key, value] of Object.entries(parsed.data)) {
      if (key === "publicRegistrationEnabled") await setPublicRegistrationEnabled(Boolean(value), actor.id);
      else await write(key, value, actor.id);
    }
    await logAudit({ userId: actor.id, action: "SETTINGS_UPDATED", entityType: "AppSetting", entityId: "settings", details: { before, after: parsed.data } });
    return NextResponse.json({ ok: true, publicRegistrationEnabled: parsed.data.publicRegistrationEnabled ?? before.publicRegistrationEnabled });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not update settings" }, { status: 400 });
  }
}
