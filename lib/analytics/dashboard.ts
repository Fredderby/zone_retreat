import { prisma } from "../db";

export type DashboardSummary = {
  total: number; verified: number; pendingVerification: number; male: number; female: number;
  fullAttendance: number; partialAttendance: number; withDependants: number; dietaryRequirements: number;
  accommodationRequests: number; assistanceRequests: number; percentages: Record<string, number>;
};
export type Distribution = { name: string; value: number };
export type DashboardCharts = {
  byRegion: Distribution[]; byGender: Distribution[]; byAgeGroup: Distribution[]; byChurchStatus: Distribution[];
  byAssembly: Distribution[]; attendanceSplit: Distribution[]; dailyTrend: Distribution[];
};
export type RecentRegistration = { id: string; registrationCode: string; fullNameRaw: string; regionGroupRaw: string | null; verificationStatus: string; createdAt: string };

export function percentage(part: number, total: number): number { return total ? Math.round((part / total) * 1000) / 10 : 0; }

function display(value: string | null | undefined): string { return value?.trim() || "Not specified"; }
function humanize(value: string | null | undefined): string { return display(value).replaceAll("_", " "); }
function dist(rows: { value: number; name: string | null }[]): Distribution[] { return rows.map((r) => ({ name: display(r.name), value: r.value })).filter((r) => r.value > 0); }

async function groupField(field: "normalizedRegionGroup" | "normalizedLocalAssembly" | "ageGroup" | "churchStatus" | "gender"): Promise<Distribution[]> {
  // `field` is restricted to a fixed internal whitelist; no user value reaches SQL identifiers.
  const rows = await prisma.$queryRawUnsafe<{ name: string | null; value: bigint | number }[]>(
    `SELECT \`${field}\` AS name, COUNT(*) AS value FROM Registration GROUP BY \`${field}\` ORDER BY \`${field}\` ASC`,
  );
  return dist(rows.map((r) => ({ name: field === "churchStatus" || field === "gender" ? humanize(r.name) : r.name, value: Number(r.value) })));
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [
    total, verified, male, female, fullAttendance, partialAttendance, withDependants,
    dietaryRequirements, accommodationRequests, assistanceRequests,
  ] = await Promise.all([
    prisma.registration.count(),
    prisma.registration.count({ where: { verificationStatus: "VERIFIED" } }),
    prisma.registration.count({ where: { gender: "MALE" } }),
    prisma.registration.count({ where: { gender: "FEMALE" } }),
    prisma.registration.count({ where: { attendanceMode: "FULL" } }),
    prisma.registration.count({ where: { attendanceMode: "PARTIAL" } }),
    prisma.registration.count({ where: { hasDependants: "YES" } }),
    prisma.registration.count({ where: { OR: [{ allergiesStatus: "REPORTED" }, { avoidanceStatus: "REPORTED" }] } }),
    prisma.registration.count({ where: { accommodationStatus: "REPORTED" } }),
    prisma.registration.count({ where: { assistanceStatus: "REPORTED" } }),
  ]);
  const pendingVerification = total - verified;
  return {
    total, verified, pendingVerification, male, female, fullAttendance, partialAttendance, withDependants, dietaryRequirements, accommodationRequests, assistanceRequests,
    percentages: {
      verified: percentage(verified, total), pendingVerification: percentage(pendingVerification, total), male: percentage(male, total), female: percentage(female, total),
      fullAttendance: percentage(fullAttendance, total), partialAttendance: percentage(partialAttendance, total), withDependants: percentage(withDependants, total),
      dietaryRequirements: percentage(dietaryRequirements, total), accommodationRequests: percentage(accommodationRequests, total), assistanceRequests: percentage(assistanceRequests, total),
    },
  };
}

export async function getDashboardCharts(): Promise<DashboardCharts> {
  const [byRegion, byGender, byAgeGroup, byChurchStatus, byAssembly, fullAttendance, partialAttendance, dailyTrend] = await Promise.all([
    groupField("normalizedRegionGroup"),
    groupField("gender"),
    groupField("ageGroup"),
    groupField("churchStatus"),
    groupField("normalizedLocalAssembly"),
    prisma.registration.count({ where: { attendanceMode: "FULL" } }),
    prisma.registration.count({ where: { attendanceMode: "PARTIAL" } }),
    prisma.$queryRaw<{ day: Date | string; count: bigint | number }[]>`
      SELECT DATE(COALESCE(submittedAt, createdAt)) AS day, COUNT(*) AS count
      FROM Registration
      GROUP BY day
      ORDER BY day ASC
    `,
  ]);

  return {
    byRegion, byGender, byAgeGroup, byChurchStatus, byAssembly,
    attendanceSplit: [{ name: "Full retreat", value: fullAttendance }, { name: "Partial retreat", value: partialAttendance }].filter((r) => r.value > 0),
    dailyTrend: dailyTrend.map((row) => { const d = new Date(row.day); const day = Number.isNaN(d.getTime()) ? String(row.day).slice(0, 10) : d.toISOString().slice(0, 10); return { name: day, value: Number(row.count) }; }),
  };
}

export async function getRecentRegistrations(): Promise<RecentRegistration[]> {
  const registrations = await prisma.registration.findMany({
    orderBy: { createdAt: "desc" }, take: 8,
    select: { id: true, registrationCode: true, fullNameRaw: true, regionGroupRaw: true, verificationStatus: true, createdAt: true },
  });
  return registrations.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
