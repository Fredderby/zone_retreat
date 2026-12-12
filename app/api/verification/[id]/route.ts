import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { markVerified, reverseVerification } from "@/lib/verification";
import { VerificationLockedError, isVerificationLocked } from "@/lib/verification-lock";

const reversalSchema = z.object({ reason: z.string().trim().min(5) });

export async function GET(_req: Request, ctx: RouteContext<"/api/verification/[id]">) {
  try { await requirePermission("verification:read"); } catch { return NextResponse.json({ error: "Forbidden" }, { status: 403 }); }
  const { id } = await ctx.params;
  const registration = await prisma.registration.findUnique({ where: { id } });
  if (!registration) return NextResponse.json({ error: "Registration not found" }, { status: 404 });
  const events = await prisma.verificationEvent.findMany({ where: { registrationId: id }, orderBy: { createdAt: "asc" } });
  const audit = await prisma.auditLog.findMany({ where: { entityType: "Registration", entityId: id, action: { in: ["VERIFICATION", "VERIFICATION_REVERSAL"] } }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ registration, events, audit });
}

export async function POST(_req: Request, ctx: RouteContext<"/api/verification/[id]">) {
  try {
    const actor = await requirePermission("verification:write");
    if (await isVerificationLocked()) return NextResponse.json({ error: "Verification is locked by the Super Admin. Verification is temporarily unavailable." }, { status: 403 });
    const { id } = await ctx.params;
    const result = await markVerified(id, actor.id);
    if (!result.ok) return NextResponse.json({ error: result.reason ?? "Already verified" }, { status: 409 });
    return NextResponse.json({ ok: true, verifiedAt: new Date().toISOString(), verifiedById: actor.id });
  } catch (error) {
    if (error instanceof VerificationLockedError) return NextResponse.json({ error: error.message }, { status: 403 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not verify registration. It may already be verified." }, { status: 400 });
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/verification/[id]">) {
  try {
    const actor = await requirePermission("verification:reverse");
    if (await isVerificationLocked()) return NextResponse.json({ error: "Verification is locked by the Super Admin. Verification changes are temporarily unavailable." }, { status: 403 });
    const { id } = await ctx.params;
    const parsed = reversalSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "A reversal reason of at least 5 characters is required." }, { status: 400 });
    await reverseVerification(id, parsed.data.reason, actor.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof VerificationLockedError) return NextResponse.json({ error: error.message }, { status: 403 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    const message = error instanceof Error ? error.message : ""; return NextResponse.json({ error: message.startsWith("A reversal reason") ? message : "Could not reverse verification." }, { status: 400 });
  }
}
