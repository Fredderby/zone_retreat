import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import {
  buildGroupCategoryBreakdown,
  buildVerificationHeatmap,
  computeAgeGroupBreakdown,
  computeBaptismBreakdown,
  computeAltarCallBreakdown,
  computeDailyCategoryVerification,
  computeDailyHeadcountGender,
  computeDailyHighestHeadcount,
  computeDailyNonMembers,
  computeDayHeadcount,
  computeDayVerification,
  computeHeadcountRanges,
  computeMembershipBreakdown,
  computeVerifiedSummary,
  computeVisitorsBreakdown,
  dateKey,
} from "@/lib/reports";

export async function GET(request: Request) {
  try {
    await requirePermission("reports:read");
    const url = new URL(request.url);
    const requestedDate = (url.searchParams.get("date") ?? "").trim();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : dateKey(new Date()) ?? "";
    const [verifiedRows, headcountEntries, baptismEntries, registeredTotal] = await Promise.all([
      prisma.registration.findMany({
        where: { verificationStatus: "VERIFIED" },
        select: { gender: true, churchStatusRaw: true, ageGroup: true, verifiedAt: true, regionGroupRaw: true, normalizedRegionGroup: true, departmentUnit: true },
      }),
      prisma.headcountEntry.findMany({
        select: { id: true, category: true, date: true, dayLabel: true, session: true, message: true, messageNumber: true, maleCount: true, femaleCount: true, altarCallMale: true, altarCallFemale: true, visitorMale: true, visitorFemale: true, updatedAt: true },
      }),
      prisma.baptismEntry.findMany({ select: { category: true, maleCount: true, femaleCount: true } }),
      prisma.registration.count(),
    ]);

    const rows = verifiedRows.map((row) => ({
      gender: row.gender,
      category: row.churchStatusRaw,
      ageGroup: row.ageGroup,
      departmentUnit: row.departmentUnit,
      verifiedAt: row.verifiedAt,
      group: row.regionGroupRaw ?? row.normalizedRegionGroup ?? null,
    }));

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      date,
      registeredTotal,
      verified: computeVerifiedSummary(rows),
      dayVerified: computeDayVerification(rows, date),
      heatmap: buildVerificationHeatmap(rows),
      groupCategory: buildGroupCategoryBreakdown(rows),
      headcountRanges: computeHeadcountRanges(headcountEntries),
      headcountDay: computeDayHeadcount(headcountEntries, date),
      dailyHighestHeadcount: computeDailyHighestHeadcount(headcountEntries),
      dailyCategoryVerification: computeDailyCategoryVerification(rows),
      dailyHeadcountGender: computeDailyHeadcountGender(headcountEntries),
      dailyNonMembers: computeDailyNonMembers(rows),
      altarCall: computeAltarCallBreakdown(headcountEntries),
      visitors: computeVisitorsBreakdown(headcountEntries),
      baptism: computeBaptismBreakdown(baptismEntries),
      membership: computeMembershipBreakdown(rows),
      ageGroups: computeAgeGroupBreakdown(rows),
    });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load report" }, { status: 500 });
  }
}
