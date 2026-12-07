import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";

async function distinct(field: "regionGroupRaw" | "districtRaw" | "localAssemblyRaw" | "ageGroup" | "churchStatusRaw") {
  const rows = await prisma.registration.findMany({ where: { [field]: { not: null } }, select: { [field]: true }, distinct: [field], orderBy: { [field]: "asc" }, take: 300 });
  return rows.map((row) => String(row[field] ?? "")).filter(Boolean);
}

export async function GET() {
  try { await requirePermission("registrations:read"); } catch { return NextResponse.json({ error: "Forbidden" }, { status: 403 }); }
  const [regions, districts, assemblies, ageGroups, churchStatuses] = await Promise.all([
    distinct("regionGroupRaw"), distinct("districtRaw"), distinct("localAssemblyRaw"), distinct("ageGroup"), distinct("churchStatusRaw"),
  ]);
  return NextResponse.json({ regions, districts, assemblies, ageGroups, churchStatuses });
}
