import { NextResponse } from "next/server";
import { getDashboardCharts, getDashboardSummary, getRecentRegistrations } from "@/lib/analytics/dashboard";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET() {
  try {
    await requirePermission("dashboard:read");
    const [summary, charts, recentRegistrations] = await Promise.all([getDashboardSummary(), getDashboardCharts(), getRecentRegistrations()]);
    return NextResponse.json({ summary, charts, recentRegistrations });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load dashboard" }, { status: 500 });
  }
}
