import * as XLSX from "xlsx";
import { prisma } from "../db";
import type { Distribution } from "./dashboard";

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

function tristate(values: (string | null | undefined)[]): Distribution[] {
  const counts = { REPORTED: 0, NONE_REPORTED: 0, UNKNOWN: 0 };
  for (const value of values) counts[value === "REPORTED" || value === "NONE_REPORTED" ? value : "UNKNOWN"] += 1;
  return [
    { name: "Dietary requirements reported", value: counts.REPORTED }, { name: "No reported dietary requirements", value: counts.NONE_REPORTED }, { name: "Response missing or unclear", value: counts.UNKNOWN },
  ];
}

function flagTristate(values: (string | null | undefined)[], reportedName: string, noneName: string): Distribution[] {
  const counts = { REPORTED: 0, NONE_REPORTED: 0, UNKNOWN: 0 };
  for (const value of values) counts[value === "REPORTED" || value === "NONE_REPORTED" ? value : "UNKNOWN"] += 1;
  return [{ name: reportedName, value: counts.REPORTED }, { name: noneName, value: counts.NONE_REPORTED }, { name: "Response missing or unclear", value: counts.UNKNOWN }];
}

export function aggregateAnalytics(records: AnalyticsRecord[]): AnalyticsSection[] {
  const total = records.length;
  const known = (predicate: (r: AnalyticsRecord) => boolean) => records.filter(predicate).length;

  const attendance = [
    { name: "Full retreat", value: known((r) => r.attendanceMode === "FULL") },
    { name: "Partial retreat", value: known((r) => r.attendanceMode === "PARTIAL") },
    { name: "Not attending", value: known((r) => r.intention === "NO") },
    { name: "Response missing or unclear", value: known((r) => r.attendanceMode !== "FULL" && r.attendanceMode !== "PARTIAL" && r.intention !== "NO") },
  ];
  // `Not attending` takes precedence over an inconsistent attendance mode so totals remain a partition.
  const notAttending = known((r) => r.intention === "NO");
  const full = known((r) => r.intention !== "NO" && r.attendanceMode === "FULL");
  const partial = known((r) => r.intention !== "NO" && r.attendanceMode === "PARTIAL");
  const attendanceRows = [
    { name: "Full retreat", value: full }, { name: "Partial retreat", value: partial }, { name: "Not attending", value: notAttending },
    { name: "Response missing or unclear", value: Math.max(0, total - full - partial - notAttending) },
  ];

  const dietaryReported = known((r) => r.allergiesStatus === "REPORTED" || r.avoidanceStatus === "REPORTED");
  const dietaryNone = known((r) => !(r.allergiesStatus === "REPORTED" || r.avoidanceStatus === "REPORTED") && (r.allergiesStatus === "NONE_REPORTED" || r.avoidanceStatus === "NONE_REPORTED"));
  const dietaryUnknown = Math.max(0, total - dietaryReported - dietaryNone); // `dietaryNone` alone cannot override a reported component
  // Strict partition: reported wins over no-reported; no-reported wins over unknown only when no component is reported.
  const dietaryNoneStrict = known((r) => !(r.allergiesStatus === "REPORTED" || r.avoidanceStatus === "REPORTED") && (r.allergiesStatus === "NONE_REPORTED" || r.avoidanceStatus === "NONE_REPORTED"));
  const dietaryUnknownStrict = total - dietaryReported - dietaryNoneStrict;
  const dietaryRows = [
    { name: "Dietary requirements reported", value: dietaryReported }, { name: "No reported dietary requirements", value: dietaryNoneStrict }, { name: "Response missing or unclear", value: dietaryUnknownStrict },
  ];
  const foodAllergyCount = known((r) => r.allergiesStatus === "REPORTED");
  const foodsToAvoidCount = known((r) => r.avoidanceStatus === "REPORTED");

  const dependantsCounts = { YES: known((r) => r.hasDependants === "YES"), NO: known((r) => r.hasDependants === "NO"), UNKNOWN: known((r) => r.hasDependants !== "YES" && r.hasDependants !== "NO") };
  const registeredDependantTotal = records.filter((r) => r.hasDependants === "YES").reduce((sum, r) => sum + (r.dependantsCount ?? 0), 0);
  const registeringWithCounts = known((r) => r.hasDependants === "YES" && typeof r.dependantsCount === "number" && r.dependantsCount > 0);
  const registeredWithoutCount = known((r) => r.hasDependants === "YES" && !(typeof r.dependantsCount === "number" && r.dependantsCount > 0));

  return [
    section("regionalDistribution", "Regional registration distribution", "Registrations by Region/Group", tally(records.map((r) => r.region))),
    section("districtDistribution", "District-level registration distribution", "Registrations by district", tally(records.map((r) => r.district))),
    section("localAssemblyParticipation", "Local assembly participation", "Registrations by local assembly", tally(records.map((r) => r.assembly))),
    section("genderDistribution", "Gender distribution", "Registrations by gender", tally(records.map((r) => r.gender), (v) => title(v))),
    section("ageGroupDistribution", "Age-group distribution", "Registrations by age group", tally(records.map((r) => r.ageGroup), (v) => v)),
    section("pastorMinisterVsChurchWorker", "Pastor/Minister versus Church Worker distribution", "Church status distribution", tally(records.map((r) => r.churchStatus)).map((r) => ({ ...r, name: r.name === "Pastor Minister" ? "Pastor/Minister" : r.name }))),
    section("departmentalDistribution", "Departmental distribution", "Department/Unit breakdown", tally(records.map((r) => r.departmentUnit))),
    section("attendance", "Full and partial attendance intentions", "Attendance intention and mode", attendanceRows, { full, partial, notAttending, unknown: attendanceRows[3].value }),
    section("dependants", "Dependant registration statistics", "Dependants and children registered alongside adults", [
      { name: "Registering dependants or children", value: dependantsCounts.YES }, { name: "No dependants", value: dependantsCounts.NO }, { name: "Response missing or unclear", value: dependantsCounts.UNKNOWN },
    ], { totalDependants: registeredDependantTotal, registeringWithCounts, registeredWithoutCount, averageDependantsPerRegisteringRegistration: dependantsCounts.YES ? Math.round((registeredDependantTotal / dependantsCounts.YES) * 10) / 10 : 0 }),
    section("dietary", "Dietary requirement statistics", "Food allergies, ingredients cannot consume, and foods to avoid", dietaryRows, { foodAllergyCount, foodsToAvoidCount, anyDietaryRestriction: dietaryReported }),
    section("accommodation", "Accommodation requirement statistics", "Special accommodation needs", flagTristate(records.map((r) => r.accommodationStatus), "Accommodation needs reported", "No accommodation needs reported")),
    section("assistance", "Special assistance statistics", "Special assistance during the retreat", flagTristate(records.map((r) => r.assistanceStatus), "Special assistance requested", "No special assistance requested")),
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
