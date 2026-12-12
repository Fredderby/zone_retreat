import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

const updateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "REGISTRATION_OFFICER", "VERIFIER", "CATERING_OFFICER", "VIEWER"]).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(request: Request, ctx: RouteContext<"/api/users/[id]">) {
  try {
    const actor = await requirePermission("users:write");
    const { id } = await ctx.params;
    const parsed = updateSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

    const before = await prisma.user.findUnique({ where: { id } });
    if (!before) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const user = await prisma.user.update({
      where: { id },
      data: parsed.data,
      select: { id: true, name: true, email: true, role: true, active: true },
    });
    await logAudit({
      userId: actor.id,
      action: "USER_UPDATED",
      entityType: "User",
      entityId: id,
      details: { before: { role: before.role, active: before.active }, after: parsed.data },
    });
    if (parsed.data.role && parsed.data.role !== before.role) await logAudit({ userId: actor.id, action: "PERMISSION_CHANGED", entityType: "User", entityId: id, details: { beforeRole: before.role, afterRole: parsed.data.role } });
    return NextResponse.json(user);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not update user" }, { status: 400 });
  }
}
