import * as XLSX from "xlsx";
import { prisma } from "../db";
import type { Distribution } from "./percentage";

export type AnalyticsFilters = { region?: string; district?: string; gender?: string; ageGroup?: string; intention?: string };
export type AnalyticsSection = { key: string; title: string; description: string; rows: Distribution[]; metrics?: Record<string, number> };
export type AnalyticsReport = { total: number; filters: AnalyticsFilters; sections: AnalyticsSection[] };

export type AnalyticsRecord = {
  region?: string | null; district?: string | null; assembly?: string | null; gender?: string | null; ageGroup?: string | null;
  churchStatus?: string | null; departmentUnit?: string | null; intention?: string | null; attendanceMode?: string | null;
  hasDependants?: string | null; dependantsCount?: number | null; allergiesStatus?: string | null; avoidanceStatus?: string | null;
  accommodationStatus?: string | null; assistanceStatus?: string | null;
};

function normalizedCategory(value: string | undefined): string | null { return value?.trim() || null; }
function clean(value: string | null | undefined): string { return value?.trim() || "Not specified"; }
function title(value: string): string { return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()); }
function tally(values: (string | null | undefined)[], label: (v: string) => string = title): Distribution[] {
  const counts = new Map<string, Distribution>();
  for (const value of values) {
    const raw = clean(value); const name = raw === "Not specified" ? raw : label(raw); const key = name.toLocaleLowerCase("en-US");
    const existing = counts.get(key); if (existing) existing.value += 1; else counts.set(key, { name, value: 1 });
  }
  return [...counts.values()].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

function section(key: string, title: string, description: string, rows: Distribution[], metrics?: Record<string, number>): AnalyticsSection { return { key, title, description, rows, metrics }; }

export function aggregateAnalytics(records: AnalyticsRecord[]): AnalyticsSection[] {
  return [
    section("regionalDistribution", "Regional registration distribution", "Registrations by Region/Group", tally(records.map((r) => r.region))),
    section("genderDistribution", "Gender distribution", "Registrations by gender", tally(records.map((r) => r.gender), (v) => title(v))),
    section("ageGroupDistribution", "Age-group distribution", "Registrations by age group", tally(records.map((r) => r.ageGroup), (v) => v)),
    section("departmentalDistribution", "Departmental distribution", "Department/Unit breakdown", tally(records.map((r) => r.departmentUnit))),
  ];
}

export async function getAnalytics(filters: AnalyticsFilters): Promise<AnalyticsReport> {
  const normalizedFilters = { ...filters, region: normalizedCategory(filters.region), district: normalizedCategory(filters.district) } as AnalyticsFilters;
  const where: Record<string, unknown> = {};
  if (filters.region?.trim()) where.normalizedRegionGroup = filters.region.trim().normalize("NFKC").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (filters.district?.trim()) where.normalizedDistrict = filters.district.trim().normalize("NFKC").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (filters.gender) where.gender = filters.gender;
  if (filters.ageGroup?.trim()) where.ageGroup = { equals: filters.ageGroup.trim() };
  if (filters.intention) where.intention = filters.intention;

  const registrations = await prisma.registration.findMany({
    where, select: {
      regionGroupRaw: true, normalizedRegionGroup: true, districtRaw: true, normalizedDistrict: true, localAssemblyRaw: true, normalizedLocalAssembly: true,
      genderRaw: true, gender: true, ageGroupRaw: true, ageGroup: true, churchStatusRaw: true, churchStatus: true, departmentUnit: true,
      intentionRaw: true, intention: true, attendanceModeRaw: true, attendanceMode: true, hasDependantsRaw: true, hasDependants: true, dependantsCount: true,
      allergiesStatus: true, avoidanceStatus: true, accommodationStatus: true, assistanceStatus: true,
    },
  });

  const records: AnalyticsRecord[] = registrations.map((r) => ({
    region: r.normalizedRegionGroup ?? r.regionGroupRaw, district: r.normalizedDistrict ?? r.districtRaw, assembly: r.normalizedLocalAssembly ?? r.localAssemblyRaw,
    gender: r.gender, ageGroup: r.ageGroup, churchStatus: r.churchStatus, departmentUnit: r.departmentUnit,
    intention: r.intention, attendanceMode: r.attendanceMode, hasDependants: r.hasDependants, dependantsCount: r.dependantsCount,
    allergiesStatus: r.allergiesStatus, avoidanceStatus: r.avoidanceStatus, accommodationStatus: r.accommodationStatus, assistanceStatus: r.assistanceStatus,
  }));

  return { total: records.length, filters, sections: aggregateAnalytics(records) };
}

export function buildAnalyticsWorkbook(report: AnalyticsReport): Buffer {
  const workbook = XLSX.utils.book_new();
  for (const item of report.sections) {
    const rows: Record<string, string | number>[] = item.rows.map((r) => ({ Category: r.name, Count: r.value, Percentage: report.total ? Math.round((r.value / report.total) * 1000) / 10 : 0 }));
    if (item.metrics) for (const [name, value] of Object.entries(item.metrics)) rows.push({ Category: `[Metric] ${name}`, Count: value, Percentage: "" as never });
    const sheet = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Category: "No registration data", Count: 0, Percentage: 0 }]);
    const safeName = item.title.replace(/[\\/?*\[\]:]/g, " ").slice(0, 31);
    XLSX.utils.book_append_sheet(workbook, sheet, safeName);
  }
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
