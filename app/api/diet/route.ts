import { NextResponse } from "next/server";
import { listDietRegistrations } from "@/lib/diet";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET(request: Request) {
  try {
    await requirePermission("diet:read");
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1); const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") ?? 30) || 30));
    const result = await listDietRegistrations({ q: url.searchParams.get("q") ?? undefined, region: url.searchParams.get("region") ?? undefined, district: url.searchParams.get("district") ?? undefined, assembly: url.searchParams.get("assembly") ?? undefined, type: url.searchParams.get("type") ?? undefined, page, pageSize });
    const { getDietSummary } = await import("@/lib/diet");
    return NextResponse.json({ ...result, summary: await getDietSummary(), page, pageSize });
  } catch (error) { if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 }); return NextResponse.json({ error: "Could not load dietary registrations" }, { status: 400 }); }
}
