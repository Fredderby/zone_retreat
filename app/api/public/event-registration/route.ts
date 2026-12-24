import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { publicEventRegistrationSchema, eventRegistrationToRaw } from "@/lib/event-registration";
import { buildRegistration } from "@/lib/import/commit";
import {
  checkPublicRegistrationRateLimit,
  isPublicRegistrationEnabled,
  validatePublicSubmissionMeta,
} from "@/lib/public-registration";
import { safeLogError } from "@/lib/safe-error";

const CLOSED_MESSAGE = "Self-registration is currently closed. Please contact the registration desk.";
const DUPLICATE_MESSAGE = "A registration with these details already exists. Please contact the registration desk if you need help.";

function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
}

function friendlyValidationMessage(message: string | undefined): string {
  if (!message) return "Please complete all required fields.";
  if (message.startsWith("Invalid option")) return "Please select a valid option.";
  return message;
}

export async function GET() {
  const enabled = await isPublicRegistrationEnabled().catch(() => true);
  return NextResponse.json({ enabled }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const receivedAt = Date.now();
  try {
    if (!(await isPublicRegistrationEnabled())) {
      return NextResponse.json({ error: CLOSED_MESSAGE }, { status: 403 });
    }

    const ip = clientIp(request);
    const rate = checkPublicRegistrationRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please wait a few minutes and try again." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      );
    }

    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const metaError = validatePublicSubmissionMeta({
      website: typeof body.website === "string" ? body.website : "",
      formStartedAt: typeof body.formStartedAt === "number" ? body.formStartedAt : null,
    }, receivedAt);
    if (metaError) return NextResponse.json({ error: metaError }, { status: 400 });

    const parsed = publicEventRegistrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: friendlyValidationMessage(parsed.error.issues[0]?.message) }, { status: 400 });
    }

    const now = new Date();
    const registration = buildRegistration(eventRegistrationToRaw({ ...parsed.data, attendeeOnSite: false }), 0, "", "");
    registration.source = "MANUAL";
    registration.importBatchId = null;
    registration.sourceRowIndex = null;
    registration.createdById = null;
    registration.updatedById = null;
    registration.submittedAt = now;
    registration.submittedAtRaw = null;
    registration.verificationStatus = "UNVERIFIED";
    registration.verifiedAt = null;
    registration.verifiedById = null;

    const duplicate = await prisma.registration.findFirst({
      where: registration.normalizedPhone
        ? { normalizedName: registration.normalizedName, normalizedPhone: registration.normalizedPhone }
        : { normalizedName: registration.normalizedName, normalizedPhone: null, ageGroup: registration.ageGroup },
      select: { id: true },
    });
    if (duplicate) return NextResponse.json({ error: DUPLICATE_MESSAGE }, { status: 409 });

    let created;
    try {
      created = await prisma.registration.create({ data: registration });
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") {
        return NextResponse.json({ error: DUPLICATE_MESSAGE }, { status: 409 });
      }
      throw error;
    }

    await logAudit({
      userId: null,
      action: "PUBLIC_REGISTRATION_CREATED",
      entityType: "Registration",
      entityId: created.id,
      details: { registrationCode: created.registrationCode, source: "PUBLIC", verificationStatus: "UNVERIFIED" },
      ip,
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json({
      registrationCode: created.registrationCode,
      fullNameRaw: created.fullNameRaw,
      verificationStatus: "UNVERIFIED",
    }, { status: 201 });
  } catch (error) {
    console.error("PUBLIC_REGISTRATION_FAILED", safeLogError(error));
    return NextResponse.json({ error: "Could not create registration. Please try again or contact the registration desk." }, { status: 500 });
  }
}
