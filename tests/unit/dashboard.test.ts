import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { distributionsWithPercentages, getDashboardCharts, getDashboardSummary, percentage } from "../../lib/analytics/dashboard";
import { prisma } from "../../lib/db";

function findValue(rows: { name: string; value: number }[], name: string): number { return rows.find((r) => r.name === name)?.value ?? 0; }

describe("dashboard aggregates", () => {
  it("rounds percentages safely", () => { expect(percentage(1, 3)).toBe(33.3); expect(percentage(1, 0)).toBe(0); });

  it("labels chart distributions with their share of the total", () => {
    expect(distributionsWithPercentages([{ name: "A", value: 1 }, { name: "B", value: 2 }], 3)).toEqual([
      { name: "A", value: 1, percent: 33.3, percentLabel: "33.3%" },
      { name: "B", value: 2, percent: 66.7, percentLabel: "66.7%" },
    ]);
    expect(distributionsWithPercentages([{ name: "Empty", value: 0 }], 0)[0]?.percentLabel).toBe("0.0%");
  });

  it("matches counts and chart splits for a seeded fixture set without touching existing rows", async () => {
    const run = randomUUID();
    const ids = Array.from({ length: 6 }, (_, i) => `dash-test-${run}-${i}`);
    const beforeSummary = await getDashboardSummary();
    const beforeCharts = await getDashboardCharts();

    await prisma.registration.createMany({
      data: [
        { id: ids[0], registrationCode: `T-${run.slice(0, 8)}-1`, normalizedName: `${run} one`, fullNameRaw: "Test One", gender: "MALE", verificationStatus: "VERIFIED", attendanceMode: "FULL", hasDependants: "YES", allergiesStatus: "REPORTED", accommodationStatus: "REPORTED", assistanceStatus: "REPORTED", submittedAt: new Date("2026-12-01T09:00:00Z"), churchStatus: "PASTOR_MINISTER", churchStatusRaw: "Adult", regionGroupRaw: `Region ${run}`, normalizedRegionGroup: `region ${run}` },
        { id: ids[1], registrationCode: `T-${run.slice(0, 8)}-2`, normalizedName: `${run} two`, fullNameRaw: "Test Two", gender: "MALE", verificationStatus: "UNVERIFIED", attendanceMode: "PARTIAL", hasDependants: "NO", submittedAt: new Date("2026-12-01T10:00:00Z"), churchStatus: "CHURCH_WORKER", churchStatusRaw: "Adult" },
        { id: ids[2], registrationCode: `T-${run.slice(0, 8)}-3`, normalizedName: `${run} three`, fullNameRaw: "Test Three", gender: "FEMALE", verificationStatus: "UNVERIFIED", attendanceMode: "FULL", hasDependants: "YES", allergiesStatus: "REPORTED", avoidanceStatus: "REPORTED", submittedAt: new Date("2026-12-02T09:00:00Z"), churchStatus: "CHURCH_WORKER", churchStatusRaw: "Youth" },
        { id: ids[3], registrationCode: `T-${run.slice(0, 8)}-4`, normalizedName: `${run} four`, fullNameRaw: "Test Four", gender: "FEMALE", verificationStatus: "UNVERIFIED", attendanceMode: "UNKNOWN", hasDependants: "NO", submittedAt: new Date("2026-12-02T10:00:00Z"), churchStatusRaw: "Youth" },
        { id: ids[4], registrationCode: `T-${run.slice(0, 8)}-5`, normalizedName: `${run} five`, fullNameRaw: "Test Five", gender: "FEMALE", verificationStatus: "UNVERIFIED", attendanceMode: "FULL", hasDependants: "NO", submittedAt: new Date("2026-12-03T09:00:00Z") },
        { id: ids[5], registrationCode: `T-${run.slice(0, 8)}-6`, normalizedName: `${run} six`, fullNameRaw: "Test Six", gender: "FEMALE", verificationStatus: "UNVERIFIED", attendanceMode: "UNKNOWN", hasDependants: "UNKNOWN", submittedAt: new Date("2026-12-03T10:00:00Z") },
      ],
    });

    try {
      const [summary, charts] = await Promise.all([getDashboardSummary(), getDashboardCharts()]);
      expect(summary.total - beforeSummary.total).toBe(6);
      expect(summary.verified - beforeSummary.verified).toBe(1);
      expect(summary.pendingVerification - beforeSummary.pendingVerification).toBe(5);
      expect(summary.male - beforeSummary.male).toBe(2);
      expect(summary.female - beforeSummary.female).toBe(4);
      expect(summary.fullAttendance - beforeSummary.fullAttendance).toBe(3);
      expect(summary.partialAttendance - beforeSummary.partialAttendance).toBe(1);
      expect(summary.withDependants - beforeSummary.withDependants).toBe(2);
      expect(summary.dietaryRequirements - beforeSummary.dietaryRequirements).toBe(2);
      expect(summary.accommodationRequests - beforeSummary.accommodationRequests).toBe(1);
      expect(summary.assistanceRequests - beforeSummary.assistanceRequests).toBe(1);
      expect(summary.male + summary.female).toBeLessThanOrEqual(summary.total);
      expect(summary.verified + summary.pendingVerification).toBe(summary.total);

      const attendanceTotal = summary.fullAttendance + summary.partialAttendance;
      expect(attendanceTotal).toBe(charts.attendanceSplit.reduce((sum, row) => sum + row.value, 0));
      expect(charts.dailyTrend).toEqual([...charts.dailyTrend].sort((a, b) => a.name.localeCompare(b.name)));
      expect(findValue(charts.dailyTrend, "2026-12-01") - findValue(beforeCharts.dailyTrend, "2026-12-01")).toBe(2);
      expect(findValue(charts.dailyTrend, "2026-12-02") - findValue(beforeCharts.dailyTrend, "2026-12-02")).toBe(2);
      expect(findValue(charts.dailyTrend, "2026-12-03") - findValue(beforeCharts.dailyTrend, "2026-12-03")).toBe(2);
      expect(findValue(charts.byGender, "MALE") - findValue(beforeCharts.byGender, "MALE")).toBe(2);
      expect(findValue(charts.byGender, "FEMALE") - findValue(beforeCharts.byGender, "FEMALE")).toBe(4);
      expect(findValue(charts.byRegion, `region ${run}`)).toBe(1);
      expect(findValue(charts.byCategory, "Adult") - findValue(beforeCharts.byCategory, "Adult")).toBe(2);
      expect(findValue(charts.byCategory, "Youth") - findValue(beforeCharts.byCategory, "Youth")).toBe(2);
    } finally { await prisma.registration.deleteMany({ where: { id: { in: ids } } }); }
  }, 60_000);
});

afterAll(async () => { await prisma.$disconnect(); });
