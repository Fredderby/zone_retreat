import type { Prisma, Registration } from "@/generated/prisma/client";
import { logAudit } from "./audit";
import { prisma } from "./db";
import { buildRegistration } from "./import/commit";
import type { FieldKey } from "./normalize";
import type { ListParams, RegistrationEditInput } from "./validation/registration";
import { registrationToRaw } from "./validation/registration";

export type RegistrationRow = Record<string, string | number | boolean | null>;
export type PaginatedRegistrations = { rows: RegistrationRow[]; total: number; page: number; pageSize: number };

function normalizedCategory(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  return value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function clean(value: unknown): string | null { return value == null || String(value).trim() === "" ? null : String(value); }

function serializeRegistration(reg: Registration): RegistrationRow {
  const output: RegistrationRow = {};
  for (const [key, value] of Object.entries(reg)) {
    output[key] = value instanceof Date ? value.toISOString() : (value as string | number | boolean | null);
  }
  return output;
}

export function registrationWhere(params: ListParams): Prisma.RegistrationWhereInput {
  const where: Prisma.RegistrationWhereInput = {};
  if (params.q?.trim()) {
    const q = params.q.trim();
    const digits = q.replace(/\D/g, "");
    const name = q.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    where.OR = [
      { registrationCode: { contains: q } },
      { fullNameRaw: { contains: q } },
      { normalizedName: { contains: name } },
      { email: { contains: q } },
      { contactRaw: { contains: q } },
      ...(digits ? [{ normalizedPhone: { contains: digits } }, { normalizedWhatsapp: { contains: digits } }] : []),
      { whatsappRaw: { contains: q } },
    ];
  }
  if (params.gender) { const gender = params.gender.trim().toUpperCase(); where.gender = (gender === "FEMALE" || gender === "F" ? "FEMALE" : gender === "MALE" || gender === "M" ? "MALE" : gender) as Prisma.RegistrationWhereInput["gender"]; }
  if (params.ageGroup) where.ageGroup = { equals: params.ageGroup };
  if (params.region) where.normalizedRegionGroup = normalizedCategory(params.region) ?? undefined;
  if (params.district) where.normalizedDistrict = normalizedCategory(params.district) ?? undefined;
  if (params.assembly) where.normalizedLocalAssembly = normalizedCategory(params.assembly) ?? undefined;
  if (params.churchStatus) where.churchStatus = params.churchStatus as Prisma.RegistrationWhereInput["churchStatus"];
  if (params.verified === "verified") where.verificationStatus = "VERIFIED";
  if (params.verified === "unverified") where.verificationStatus = "UNVERIFIED";
  return where;
}

const sortColumns: Record<string, string> = {
  registrationCode: "registrationCode",
  fullName: "fullNameRaw",
  fullNameRaw: "fullNameRaw",
  name: "fullNameRaw",
  contactNumber: "contactRaw",
  contactRaw: "contactRaw",
  createdAt: "createdAt",
  registrationDate: "createdAt",
  submittedAt: "submittedAt",
  gender: "gender",
  ageGroup: "ageGroup",
  district: "districtRaw",
  region: "regionGroupRaw",
  regionGroup: "regionGroupRaw",
  assembly: "localAssemblyRaw",
  localAssembly: "localAssemblyRaw",
  status: "churchStatus",
  verificationStatus: "verificationStatus",
};

export async function listRegistrations(params: ListParams): Promise<PaginatedRegistrations> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;
  const where = registrationWhere(params);
  const sort = sortColumns[params.sort ?? "createdAt"] ?? "createdAt";
  const order = params.order ?? "desc";

  const [registrations, total] = await Promise.all([
    prisma.registration.findMany({ where, orderBy: { [sort]: order }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.registration.count({ where }),
  ]);
  return { rows: registrations.map(serializeRegistration), total, page, pageSize };
}

export async function listRegistrationsForExport(params: ListParams): Promise<RegistrationRow[]> {
  const registrations = await prisma.registration.findMany({
    where: registrationWhere(params),
    orderBy: { createdAt: "desc" },
    take: 50_000,
  });
  return registrations.map(serializeRegistration);
}

export async function getRegistration(id: string): Promise<RegistrationRow | null> {
  const registration = await prisma.registration.findUnique({ where: { id } });
  if (!registration) return null;
  const output = serializeRegistration(registration);
  if (registration.verifiedById) {
    const verifier = await prisma.user.findUnique({ where: { id: registration.verifiedById }, select: { name: true, email: true } });
    output.verifiedByName = verifier?.name ?? verifier?.email ?? null;
  }
  return output;
}

export async function updateRegistration(id: string, input: RegistrationEditInput, actorId: string): Promise<RegistrationRow> {
  const existing = await prisma.registration.findUnique({ where: { id } });
  if (!existing) throw new Error("Registration not found.");

  const raw = registrationToRaw(existing as unknown as Record<string, unknown>);
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) raw[key as FieldKey] = value;
  }

  const derived = buildRegistration(raw, existing.sourceRowIndex ?? 0, existing.importBatchId ?? "", actorId);
  const updateData: Prisma.RegistrationUpdateInput = {
    submittedAtRaw: clean(raw.timestamp),
    submittedAt: derived.submittedAt,
    email: clean(raw.email),
    fullNameRaw: derived.fullNameRaw,
    normalizedName: derived.normalizedName,
    genderRaw: clean(raw.gender),
    gender: derived.gender,
    ageGroupRaw: clean(raw.ageGroup),
    ageGroup: derived.ageGroup,
    contactRaw: clean(raw.contactNumber),
    normalizedPhone: derived.normalizedPhone,
    phoneHash: derived.phoneHash,
    whatsappRaw: clean(raw.whatsappNumber),
    normalizedWhatsapp: derived.normalizedWhatsapp,
    residentialArea: clean(raw.residentialArea),
    localAssemblyRaw: clean(raw.localAssembly),
    normalizedLocalAssembly: derived.normalizedLocalAssembly,
    districtRaw: clean(raw.district),
    normalizedDistrict: derived.normalizedDistrict,
    regionGroupRaw: clean(raw.regionGroup),
    normalizedRegionGroup: derived.normalizedRegionGroup,
    departmentUnit: clean(raw.departmentUnit),
    churchStatusRaw: clean(raw.churchStatus),
    churchStatus: derived.churchStatus,
    intentionRaw: clean(raw.intention),
    intention: derived.intention,
    attendanceModeRaw: clean(raw.attendanceMode),
    attendanceMode: derived.attendanceMode,
    partialAttendanceDays: clean(raw.partialAttendanceDays),
    hasDependantsRaw: clean(raw.hasDependants),
    hasDependants: derived.hasDependants,
    dependantsCount: derived.dependantsCount,
    allergiesRaw: clean(raw.allergies),
    allergiesStatus: derived.allergiesStatus,
    allergensSpecified: clean(raw.allergensSpecified),
    avoidancesRaw: clean(raw.avoidances),
    avoidanceStatus: derived.avoidanceStatus,
    avoidancesSpecified: clean(raw.avoidances), // original wording, never infer absence
    accommodationRaw: clean(raw.accommodation),
    accommodationStatus: derived.accommodationStatus,
    accommodationDetails: clean(raw.accommodationDetails),
    assistanceRaw: clean(raw.assistance),
    assistanceStatus: derived.assistanceStatus,
    assistanceDetails: clean(raw.assistanceDetails),
    updatedById: actorId,
  };

  const updated = await prisma.registration.update({ where: { id }, data: updateData });
  await logAudit({
    userId: actorId,
    action: "REGISTRATION_EDIT",
    entityType: "Registration",
    entityId: id,
    details: { changedFields: Object.keys(input), registrationCode: updated.registrationCode },
  });
  return serializeRegistration(updated);
}
