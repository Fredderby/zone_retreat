import * as XLSX from "xlsx";
import { afterAll, describe, expect, it } from "vitest";
import { aggregateAnalytics, buildAnalyticsWorkbook, getAnalytics } from "../../lib/analytics/breakdowns";
import { prisma } from "../../lib/db";

const sum = (rows: { value: number }[]) => rows.reduce((total, row) => total + row.value, 0);
function find(sections: { key: string; rows: { name: string; value: number }[]; metrics?: Record<string, number> }[], key: string) { return sections.find((s) => s.key === key); }

const fixtures = [
  { region: "Abeka Lapaz", district: "Capital Hill", assembly: "Capital hill", gender: "MALE", ageGroup: "41-60 years", churchStatus: "PASTOR_MINISTER", departmentUnit: "Pastor", intention: "YES", attendanceMode: "FULL", hasDependants: "YES", dependantsCount: 2, allergiesStatus: "REPORTED", avoidanceStatus: "REPORTED", accommodationStatus: "REPORTED", assistanceStatus: "REPORTED" },
  { region: "Abeka - Lapaz", district: "Capital hill", assembly: "Capital hill", gender: "FEMALE", ageGroup: "26-40 years", churchStatus: "CHURCH_WORKER", departmentUnit: "Choir", intention: "YES", attendanceMode: "PARTIAL", hasDependants: "YES", dependantsCount: 3, allergiesStatus: "NONE_REPORTED", avoidanceStatus: "NONE_REPORTED", accommodationStatus: "NONE_REPORTED", assistanceStatus: "NONE_REPORTED" },
  { region: "Anyaa", district: "Anyaa", assembly: "Anyaa", gender: "FEMALE", ageGroup: "41-60 years", churchStatus: "OTHER", departmentUnit: null, intention: "NO", attendanceMode: "FULL", hasDependants: "NO", dependantsCount: 0, allergiesStatus: "UNKNOWN", avoidanceStatus: "UNKNOWN", accommodationStatus: "UNKNOWN", assistanceStatus: "UNKNOWN" },
];

describe("analytics", () => {
  it("produces all 12 accurate sections with partitioned totals", () => {
    const sections = aggregateAnalytics(fixtures);
    expect(sections).toHaveLength(12);
    expect(sections.map((s) => s.key)).toEqual([
      "regionalDistribution","districtDistribution","localAssemblyParticipation","genderDistribution","ageGroupDistribution","pastorMinisterVsChurchWorker","departmentalDistribution","attendance","dependants","dietary","accommodation","assistance",
    ]);
    for (const key of ["regionalDistribution","districtDistribution","localAssemblyParticipation","genderDistribution","ageGroupDistribution","pastorMinisterVsChurchWorker","departmentalDistribution","attendance","dependants","dietary","accommodation","assistance"]) expect(sum(find(sections, key)?.rows ?? [])).toBe(fixtures.length);
    const pastor = find(sections, "pastorMinisterVsChurchWorker");
    expect(pastor?.rows.find((r) => r.name === "Pastor/Minister")?.value).toBe(1);
    expect(pastor?.rows.find((r) => r.name === "Church Worker")?.value).toBe(1);
    expect((pastor?.rows.find((r) => r.name === "Pastor/Minister")?.value ?? 0) + (pastor?.rows.find((r) => r.name === "Church Worker")?.value ?? 0)).toBe(2); // known statuses
    expect(find(sections, "dependants")?.metrics?.totalDependants).toBe(5);
  });

  it("groups case/spelling display-label variants into one unique row", () => {
    const base = fixtures[0]; const departments = ["Children", "CHILDREN", "children"];
    const sections = aggregateAnalytics(departments.map((departmentUnit) => ({ ...base, departmentUnit })));
    const departmentRows = find(sections, "departmentalDistribution")?.rows ?? [];
    expect(departmentRows.map((row) => row.name)).toEqual(["Children"]); expect(departmentRows[0]?.value).toBe(3);
    for (const section of sections) expect(new Set(section.rows.map((row) => row.name)).size).toBe(section.rows.length);
  });

  it("builds a valid xlsx workbook with one sheet per category", () => {
    const report = { total: fixtures.length, filters: {}, sections: aggregateAnalytics(fixtures) };
    const buffer = buildAnalyticsWorkbook(report);
    const workbook = XLSX.read(buffer, { type: "buffer" });
    expect(workbook.SheetNames).toHaveLength(12);
    expect(workbook.SheetNames[0]?.startsWith("Regional registration")).toBe(true);
  });

  it("filters by region, district, gender, age group and attendance intention consistently", async () => { // slow remote DB
    const unfiltered = await getAnalytics({});
    const regionOnly = await getAnalytics({ region: "Abeka Lapaz" });
    const regionAndGender = await getAnalytics({ region: "Abeka Lapaz", gender: "MALE" });
    const combined = await getAnalytics({ region: "Abeka Lapaz", district: "Capital Hill", gender: "MALE", ageGroup: "41-60 years", intention: "YES" });
    expect(regionOnly.total).toBeGreaterThan(0);
    expect(regionOnly.total).toBeLessThanOrEqual(unfiltered.total);
    expect(regionAndGender.total).toBeGreaterThan(0);
    expect(regionAndGender.total).toBeLessThanOrEqual(regionOnly.total);
    expect(combined.total).toBeGreaterThan(0);
    expect(combined.total).toBeLessThanOrEqual(regionAndGender.total);
    expect(sum(find(regionAndGender.sections, "genderDistribution")?.rows ?? [])).toBe(regionAndGender.total);
  }, 60_000);
});

afterAll(async () => { await prisma.$disconnect(); });
