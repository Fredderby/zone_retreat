import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { eventRegistrationSchema, eventRegistrationToRaw, isEventPointRegistrationOpen } from "@/lib/event-registration";
import { buildRegistration } from "@/lib/import/commit";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { safeLogError } from "@/lib/safe-error";
import { markVerified } from "@/lib/verification";

export async function POST(request: Request) {
  try {
    const actor = await requirePermission("registrations:create");
    const parsed = eventRegistrationSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid registration details", issues: parsed.error.issues }, { status: 400 });

    const now = new Date();
    if (!isEventPointRegistrationOpen(now)) return NextResponse.json({ error: "Event registration opens on 20 December 2026." }, { status: 403 });

    const registration = buildRegistration(eventRegistrationToRaw(parsed.data), 0, "", actor.id);
    registration.source = "MANUAL";
    registration.importBatchId = null;
    registration.sourceRowIndex = null;
    registration.submittedAt = now;
    registration.submittedAtRaw = null;

    const created = await prisma.registration.create({ data: registration });
    await logAudit({
      userId: actor.id,
      action: "EVENT_REGISTRATION_CREATED",
      entityType: "Registration",
      entityId: created.id,
      details: { registrationCode: created.registrationCode, attendeeOnSite: parsed.data.attendeeOnSite, fields: ["fullName", "contactNumber", "gender", "group", "ageGroup", "roleStatus", "category"] },
    });

    let verificationStatus: "VERIFIED" | "UNVERIFIED" = "UNVERIFIED";
    if (parsed.data.attendeeOnSite) {
      const result = await markVerified(created.id, actor.id);
      if (result.ok) verificationStatus = "VERIFIED";
    }

    return NextResponse.json({ id: created.id, registrationCode: created.registrationCode, fullNameRaw: created.fullNameRaw, verificationStatus }, { status: 201 });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error("EVENT_REGISTRATION_CREATE_FAILED", safeLogError(error));
    return NextResponse.json({ error: "Could not create registration. Check for duplicates or invalid details." }, { status: 400 });
  }
}
