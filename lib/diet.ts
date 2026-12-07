import type { Prisma, TriState } from "@/generated/prisma/client";
import { prisma } from "./db";

export type DietListParams = { q?: string; region?: string; district?: string; assembly?: string; type?: string; page?: number; pageSize?: number };
export type DietRow = {
  id: string; registrationCode: string; fullNameRaw: string; contactRaw: string | null; gender: string; localAssemblyRaw: string | null; districtRaw: string | null; regionGroupRaw: string | null;
  allergiesStatus: TriState; allergensSpecified: string | null; avoidanceStatus: TriState; avoidancesRaw: string | null; avoidancesSpecified: string | null; accommodationStatus: TriState; accommodationDetails: string | null; assistanceStatus: TriState; assistanceDetails: string | null;
};
export type DietSummary = { foodAllergies: number; dietaryRestrictions: number; accommodationNeeds: number; specialAssistance: number };

export { DIET_LABELS, dietLabel } from "./diet-labels";

function normalizedCategory(value: string | undefined): string | null { return value?.trim().normalize("NFKC").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim() || null; }

export function dietWhere(params: DietListParams): Prisma.RegistrationWhereInput {
  const where: Prisma.RegistrationWhereInput = {};
  const and: Prisma.RegistrationWhereInput[] = [];
  if (params.q?.trim()) {
    const q = params.q.trim(); const digits = q.replace(/\D/g, "");
    and.push({ OR: [{ fullNameRaw: { contains: q } }, { normalizedName: { contains: q.toLowerCase() } }, { registrationCode: { contains: q } }, { contactRaw: { contains: q } }, ...(digits ? [{ normalizedPhone: { contains: digits } }] : [])] });
  }
  if (params.region?.trim()) where.normalizedRegionGroup = normalizedCategory(params.region) ?? undefined;
  if (params.district?.trim()) where.normalizedDistrict = normalizedCategory(params.district) ?? undefined;
  if (params.assembly?.trim()) where.normalizedLocalAssembly = normalizedCategory(params.assembly) ?? undefined;

  switch (params.type) {
    case "food_allergies": and.push({ allergiesStatus: "REPORTED" }); break;
    case "dietary_restrictions": and.push({ OR: [{ allergiesStatus: "REPORTED" }, { avoidanceStatus: "REPORTED" }] }); break;
    case "accommodation": and.push({ accommodationStatus: "REPORTED" }); break;
    case "assistance": and.push({ assistanceStatus: "REPORTED" }); break;
    case "REPORTED": and.push({ OR: [{ allergiesStatus: "REPORTED" }, { avoidanceStatus: "REPORTED" }, { accommodationStatus: "REPORTED" }, { assistanceStatus: "REPORTED" }] }); break;
    case "UNKNOWN": and.push({ OR: [{ allergiesStatus: "UNKNOWN" }, { avoidanceStatus: "UNKNOWN" }, { accommodationStatus: "UNKNOWN" }, { assistanceStatus: "UNKNOWN" }] }); break;
    case "NONE_REPORTED": and.push({ allergiesStatus: "NONE_REPORTED", avoidanceStatus: "NONE_REPORTED", accommodationStatus: "NONE_REPORTED", assistanceStatus: "NONE_REPORTED" }); break;
    case "relevant": and.push({ OR: [{ allergiesStatus: { not: "NONE_REPORTED" } }, { avoidanceStatus: { not: "NONE_REPORTED" } }, { accommodationStatus: { not: "NONE_REPORTED" } }, { assistanceStatus: { not: "NONE_REPORTED" } }] }); break;
    default: break;
  }

  return { ...where, ...(and.length ? { AND: and } : {}) };
}

export async function listDietRegistrations(params: DietListParams): Promise<{ rows: DietRow[]; total: number }> {
  const page = params.page ?? 1; const pageSize = params.pageSize ?? 30; const where = dietWhere(params);
  const [rows, total] = await Promise.all([
    prisma.registration.findMany({ where, orderBy: [{ allergiesStatus: "desc" }, { accommodationStatus: "desc" }, { createdAt: "desc" }], skip: (page - 1) * pageSize, take: pageSize, select: { id: true, registrationCode: true, fullNameRaw: true, contactRaw: true, gender: true, localAssemblyRaw: true, districtRaw: true, regionGroupRaw: true, allergiesStatus: true, allergensSpecified: true, avoidanceStatus: true, avoidancesRaw: true, avoidancesSpecified: true, accommodationStatus: true, accommodationDetails: true, assistanceStatus: true, assistanceDetails: true } }),
    prisma.registration.count({ where }),
  ]);
  return { rows, total };
}

export async function listDietRegistrationsForExport(params: DietListParams): Promise<DietRow[]> {
  return prisma.registration.findMany({
    where: dietWhere(params), orderBy: { createdAt: "desc" }, take: 50_000,
    select: { id: true, registrationCode: true, fullNameRaw: true, contactRaw: true, gender: true, localAssemblyRaw: true, districtRaw: true, regionGroupRaw: true, allergiesStatus: true, allergensSpecified: true, avoidanceStatus: true, avoidancesRaw: true, avoidancesSpecified: true, accommodationStatus: true, accommodationDetails: true, assistanceStatus: true, assistanceDetails: true },
  });
}

export async function getDietSummary(): Promise<DietSummary> {
  const [foodAllergies, dietaryRestrictions, accommodationNeeds, specialAssistance] = await Promise.all([
    prisma.registration.count({ where: { allergiesStatus: "REPORTED" } }),
    prisma.registration.count({ where: { OR: [{ allergiesStatus: "REPORTED" }, { avoidanceStatus: "REPORTED" }] } }),
    prisma.registration.count({ where: { accommodationStatus: "REPORTED" } }),
    prisma.registration.count({ where: { assistanceStatus: "REPORTED" } }),
  ]);
  return { foodAllergies, dietaryRestrictions, accommodationNeeds, specialAssistance };
}
