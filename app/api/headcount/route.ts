import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { computeHeadcountPeaks, headcountEntrySchema, parseHeadcountCategory, validateHeadcountMessage } from "@/lib/headcount";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { safeLogError } from "@/lib/safe-error";

export async function GET(request: Request) {
  try {
    await requirePermission("headcount:read");
    const url = new URL(request.url);
    const category = parseHeadcountCategory(url.searchParams.get("category"));
    const date = (url.searchParams.get("date") ?? "").trim();
    const day = (url.searchParams.get("day") ?? "").trim();
    const q = (url.searchParams.get("q") ?? "").trim();
    const where: Prisma.HeadcountEntryWhereInput = {
      category,
      ...(date ? { date } : {}),
      ...(day ? { dayLabel: day } : {}),
      ...(q ? { OR: [{ message: { contains: q } }, { session: { contains: q } }, { strikingTestimony: { contains: q } }] } : {}),
    };
    const [rows, categoryRows, allPeakRows] = await Promise.all([
      prisma.headcountEntry.findMany({ where, orderBy: [{ date: "asc" }, { dayLabel: "asc" }, { messageNumber: "asc" }, { createdAt: "asc" }] }),
      prisma.headcountEntry.findMany({ where: { category }, select: { maleCount: true, femaleCount: true, altarCallMale: true, altarCallFemale: true, visitorMale: true, visitorFemale: true } }),
      prisma.headcountEntry.findMany({ select: { category: true, date: true, session: true, message: true, dayLabel: true, messageNumber: true, maleCount: true, femaleCount: true } }),
    ]);
    const totals = categoryRows.reduce(
      (sum, row) => ({ male: sum.male + row.maleCount, female: sum.female + row.femaleCount, altarMale: sum.altarMale + row.altarCallMale, altarFemale: sum.altarFemale + row.altarCallFemale, visitorMale: sum.visitorMale + row.visitorMale, visitorFemale: sum.visitorFemale + row.visitorFemale, entries: sum.entries + 1 }),
      { male: 0, female: 0, altarMale: 0, altarFemale: 0, visitorMale: 0, visitorFemale: 0, entries: 0 },
    );
    const peaks = computeHeadcountPeaks(allPeakRows);
    return NextResponse.json({ category, date: date || null, day: day || null, q: q || null, rows, totals, peaks });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error("HEADCOUNT_LIST_FAILED", safeLogError(error));
    return NextResponse.json({ error: "Could not load headcount entries" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requirePermission("headcount:write");
    const parsed = headcountEntrySchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid headcount details", issues: parsed.error.issues }, { status: 400 });
    const messageError = validateHeadcountMessage(parsed.data);
    if (messageError) return NextResponse.json({ error: messageError }, { status: 400 });

    const existing = await prisma.headcountEntry.findFirst({
      where: { category: parsed.data.category, date: parsed.data.date, session: parsed.data.session, message: parsed.data.message },
      select: { id: true },
    });
    if (existing) return NextResponse.json({ error: "An entry for this message on this date already exists. Edit it below instead.", id: existing.id }, { status: 409 });

    const created = await prisma.headcountEntry.create({
      data: { ...parsed.data, strikingTestimony: parsed.data.strikingTestimony?.trim() ? parsed.data.strikingTestimony.trim() : null, createdById: actor.id, updatedById: actor.id },
    });
    await logAudit({ userId: actor.id, action: "HEADCOUNT_CREATED", entityType: "HeadcountEntry", entityId: created.id, details: { category: created.category, date: created.date, session: created.session, message: created.message } });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    if ((error as { code?: string }).code === "P2002") return NextResponse.json({ error: "An entry for this message on this date already exists. Edit it below instead." }, { status: 409 });
    console.error("HEADCOUNT_CREATE_FAILED", safeLogError(error));
    return NextResponse.json({ error: "Could not save headcount entry." }, { status: 400 });
  }
}
