import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { BAPTISM_CATEGORIES, EMPTY_BAPTISM, baptismSubmitSchema, type BaptismSubmit } from "@/lib/baptism";
import { prisma } from "@/lib/db";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

function toCounts(entries: { category: string; maleCount: number; femaleCount: number }[]): BaptismSubmit {
  const result: BaptismSubmit = {
    ADULT: { ...EMPTY_BAPTISM.ADULT },
    YOUTH: { ...EMPTY_BAPTISM.YOUTH },
    CHILDREN: { ...EMPTY_BAPTISM.CHILDREN },
    CAMPUS: { ...EMPTY_BAPTISM.CAMPUS },
  };
  for (const entry of entries) {
    if (entry.category in result) {
      const key = entry.category as keyof BaptismSubmit;
      result[key] = { maleCount: entry.maleCount, femaleCount: entry.femaleCount };
    }
  }
  return result;
}

export async function GET() {
  try {
    await requirePermission("headcount:read");
    const entries = await prisma.baptismEntry.findMany({ orderBy: { category: "asc" } });
    const updatedAt = entries.reduce<string | null>((latest, entry) => {
      const iso = entry.updatedAt.toISOString();
      return !latest || iso > latest ? iso : latest;
    }, null);
    return NextResponse.json({ counts: toCounts(entries), updatedAt }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load baptism breakdown" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const actor = await requirePermission("headcount:write");
    const parsed = baptismSubmitSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid baptism counts", issues: parsed.error.issues }, { status: 400 });
    }
    const before = await prisma.baptismEntry.findMany();
    await prisma.$transaction(
      BAPTISM_CATEGORIES.map((category) => {
        const counts = parsed.data[category];
        return prisma.baptismEntry.upsert({
          where: { category },
          create: { category, maleCount: counts.maleCount, femaleCount: counts.femaleCount, createdById: actor.id, updatedById: actor.id },
          update: { maleCount: counts.maleCount, femaleCount: counts.femaleCount, updatedById: actor.id },
        });
      }),
      { timeout: 20000, maxWait: 10000 },
    );
    await logAudit({
      userId: actor.id,
      action: "BAPTISM_UPDATED",
      entityType: "BaptismEntry",
      details: { before: toCounts(before), after: parsed.data },
    });
    return NextResponse.json({ counts: parsed.data, updatedAt: new Date().toISOString() });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error("BAPTISM_PUT_ERROR", error);
    return NextResponse.json({ error: "Could not save baptism breakdown" }, { status: 500 });
  }
}
