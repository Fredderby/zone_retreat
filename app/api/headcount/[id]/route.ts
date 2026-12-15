import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { headcountEntrySchema, validateHeadcountMessage } from "@/lib/headcount";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { safeLogError } from "@/lib/safe-error";

export async function PATCH(request: Request, ctx: RouteContext<"/api/headcount/[id]">) {
  try {
    const actor = await requirePermission("headcount:write");
    const { id } = await ctx.params;
    const parsed = headcountEntrySchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid headcount details", issues: parsed.error.issues }, { status: 400 });
    const messageError = validateHeadcountMessage(parsed.data);
    if (messageError) return NextResponse.json({ error: messageError }, { status: 400 });

    const before = await prisma.headcountEntry.findUnique({ where: { id } });
    if (!before) return NextResponse.json({ error: "Headcount entry not found" }, { status: 404 });

    const duplicate = await prisma.headcountEntry.findFirst({
      where: { id: { not: id }, category: parsed.data.category, date: parsed.data.date, session: parsed.data.session, message: parsed.data.message },
      select: { id: true },
    });
    if (duplicate) return NextResponse.json({ error: "Another entry already exists for this message on this date. Edit that entry instead." }, { status: 409 });

    const updated = await prisma.headcountEntry.update({
      where: { id },
      data: { ...parsed.data, strikingTestimony: parsed.data.strikingTestimony?.trim() ? parsed.data.strikingTestimony.trim() : null, updatedById: actor.id },
    });
    await logAudit({ userId: actor.id, action: "HEADCOUNT_UPDATED", entityType: "HeadcountEntry", entityId: id, details: { before: { category: before.category, date: before.date, session: before.session, message: before.message }, after: { category: updated.category, date: updated.date, session: updated.session, message: updated.message } } });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    if ((error as { code?: string }).code === "P2002") return NextResponse.json({ error: "Another entry already exists for this message on this date. Edit that entry instead." }, { status: 409 });
    console.error("HEADCOUNT_UPDATE_FAILED", safeLogError(error));
    return NextResponse.json({ error: "Could not update headcount entry." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/headcount/[id]">) {
  try {
    const actor = await requirePermission("headcount:write");
    const { id } = await ctx.params;
    const existing = await prisma.headcountEntry.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Headcount entry not found" }, { status: 404 });
    await prisma.headcountEntry.delete({ where: { id } });
    await logAudit({ userId: actor.id, action: "HEADCOUNT_DELETED", entityType: "HeadcountEntry", entityId: id, details: { category: existing.category, date: existing.date, session: existing.session, message: existing.message } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error("HEADCOUNT_DELETE_FAILED", safeLogError(error));
    return NextResponse.json({ error: "Could not delete headcount entry." }, { status: 400 });
  }
}
