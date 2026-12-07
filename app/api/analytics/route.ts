import { NextResponse } from "next/server";
import { z } from "zod";
import { getAnalytics } from "@/lib/analytics/breakdowns";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

const filtersSchema = z.object({
  region: z.string().optional(), district: z.string().optional(), gender: z.string().optional(), ageGroup: z.string().optional(), intention: z.enum(["YES", "NO", "UNKNOWN"]).optional(),
});

export async function GET(request: Request) {
  try {
    await requirePermission("analytics:read");
    const filters = filtersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    return NextResponse.json(await getAnalytics(filters));
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Invalid analytics filters" }, { status: 400 });
  }
}
