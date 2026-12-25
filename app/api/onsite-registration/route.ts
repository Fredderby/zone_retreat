import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, requirePermission, requireUser } from "@/lib/rbac";
import { getOnsiteRegistrationState, setOnsiteRegistrationEnabled } from "@/lib/onsite-registration";

const schema = z.object({ enabled: z.boolean() });

export async function GET() {
  try {
    const actor = await requirePermission("dashboard:read");
    const state = await getOnsiteRegistrationState();
    return NextResponse.json({ ...state, canManage: actor.role === "SUPER_ADMIN" });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load on-site registration status" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireUser();
    if (actor.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Only the Super Admin can turn on-site registration on or off." }, { status: 403 });
    }
    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid on-site registration value" }, { status: 400 });

    const before = await getOnsiteRegistrationState();
    const after = await setOnsiteRegistrationEnabled(parsed.data.enabled, actor.id);
    await logAudit({
      userId: actor.id,
      action: parsed.data.enabled ? "ONSITE_REGISTRATION_ENABLED" : "ONSITE_REGISTRATION_DISABLED",
      entityType: "AppSetting",
      entityId: "onsiteRegistrationEnabled",
      details: { before: { enabled: before.enabled }, after: { enabled: after.enabled }, scope: "all_accounts" },
    });
    return NextResponse.json({ ...after, canManage: true });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not update on-site registration status" }, { status: 500 });
  }
}
