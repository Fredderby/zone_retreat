import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, requirePermission, requireUser } from "@/lib/rbac";
import { getVerificationLockState, setVerificationLock } from "@/lib/verification-lock";

const schema = z.object({ locked: z.boolean() });

export async function GET() {
  try {
    await requirePermission("dashboard:read");
    return NextResponse.json(await getVerificationLockState());
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load verification lock" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireUser();
    if (actor.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Only the Super Admin can lock or unlock verification." }, { status: 403 });
    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid verification lock value" }, { status: 400 });

    const before = await getVerificationLockState();
    const after = await setVerificationLock(parsed.data.locked, actor.id);
    await logAudit({
      userId: actor.id,
      action: parsed.data.locked ? "VERIFICATION_LOCKED" : "VERIFICATION_UNLOCKED",
      entityType: "AppSetting",
      entityId: "verificationLocked",
      details: { before: { locked: before.locked }, after: { locked: after.locked } },
    });
    return NextResponse.json(after);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not update verification lock" }, { status: 500 });
  }
}
