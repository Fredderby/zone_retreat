import { NextResponse } from "next/server";
import { z } from "zod";
import { buildAnalyticsWorkbook, getAnalytics } from "@/lib/analytics/breakdowns";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

const filtersSchema = z.object({ region: z.string().optional(), district: z.string().optional(), gender: z.string().optional(), ageGroup: z.string().optional(), intention: z.enum(["YES", "NO", "UNKNOWN"]).optional() });

export async function GET(request: Request) {
  try {
    await requirePermission("analytics:export");
    const filters = filtersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const report = await getAnalytics(filters);
    const buffer = buildAnalyticsWorkbook(report);
    return new NextResponse(new Uint8Array(buffer), {
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="retreat-analytics-${new Date().toISOString().slice(0, 10)}.xlsx"`, "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not export analytics" }, { status: 400 });
  }
}
