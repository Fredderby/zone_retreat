import type { Prisma, Registration } from "@/generated/prisma/client";
import { logAudit } from "./audit";
import { prisma } from "./db";
import { buildRegistration } from "./import/commit";
import { isNonMemberRole } from "./membership";
import { toProperName } from "./names";
import type { FieldKey } from "./normalize";
import type { ListParams, RegistrationEditInput } from "./validation/registration";
import { registrationToRaw } from "./validation/registration";

export type RegistrationRow = Record<string, string | number | boolean | null>;
export type PaginatedRegistrations = { rows: RegistrationRow[]; total: number; page: number; pageSize: number };

function normalizedCategory(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  return value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function rawDb(value: string | undefined): string { return value ?? ""; }

function serializeRegistration(reg: Registration): RegistrationRow {
  const output: RegistrationRow = {};
  for (const [key, value] of Object.entries(reg)) {
    output[key] = value instanceof Date ? value.toISOString() : (value as string | number | boolean | null);
  }
  return output;
}

export function registrationWhere(params: ListParams, nonMemberRoles: string[] = []): Prisma.RegistrationWhereInput {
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
  if (params.category) where.churchStatusRaw = { equals: params.category };
  if (params.membership === "NON_MEMBER") {
    where.departmentUnit = { in: nonMemberRoles };
  } else if (params.membership === "MEMBER" && nonMemberRoles.length > 0) {
    where.AND = [{ OR: [{ departmentUnit: null }, { departmentUnit: { notIn: nonMemberRoles } }] }];
  }
  if (params.verified === "verified") where.verificationStatus = "VERIFIED";
  if (params.verified === "unverified") where.verificationStatus = "UNVERIFIED";
  return where;
}

async function nonMemberRoleValues(): Promise<string[]> {
  const rows = await prisma.registration.findMany({
    where: { departmentUnit: { not: null } },
    select: { departmentUnit: true },
    distinct: ["departmentUnit"],
  });
  return rows
    .map((row) => row.departmentUnit)
    .filter((value): value is string => Boolean(value) && isNonMemberRole(value));
}

async function resolvedRegistrationWhere(params: ListParams): Promise<Prisma.RegistrationWhereInput> {
  if (!params.membership) return registrationWhere(params);
  return registrationWhere(params, await nonMemberRoleValues());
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
  const where = await resolvedRegistrationWhere(params);
  const sort = sortColumns[params.sort ?? "createdAt"] ?? "createdAt";
  const order = params.order ?? "desc";

  const [registrations, total] = await Promise.all([
    prisma.registration.findMany({ where, orderBy: { [sort]: order }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.registration.count({ where }),
  ]);
  return { rows: registrations.map(serializeRegistration), total, page, pageSize };
}

export async function listRegistrationsForExport(params: ListParams): Promise<RegistrationRow[]> {
  const where = await resolvedRegistrationWhere(params);
  const sort = sortColumns[params.sort ?? "createdAt"] ?? "createdAt";
  const order = params.order ?? "desc";
  const registrations = await prisma.registration.findMany({
    where,
    orderBy: { [sort]: order },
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

export async function deleteRegistration(id: string, actorId: string): Promise<{ id: string; registrationCode: string; fullNameRaw: string } | null> {
  const existing = await prisma.registration.findUnique({ where: { id }, select: { id: true, registrationCode: true, fullNameRaw: true, verificationStatus: true, source: true } });
  if (!existing) return null;
  await prisma.$transaction(async (tx) => {
    await tx.importedRow.updateMany({ where: { registrationId: id }, data: { registrationId: null } });
    await tx.duplicateReview.updateMany({ where: { existingRegistrationId: id }, data: { existingRegistrationId: null } });
    await tx.duplicateReview.updateMany({ where: { createdRegistrationId: id }, data: { createdRegistrationId: null } });
    await tx.registration.delete({ where: { id } });
  });
  await logAudit({
    userId: actorId,
    action: "REGISTRATION_DELETED",
    entityType: "Registration",
    entityId: id,
    details: { registrationCode: existing.registrationCode, fullName: existing.fullNameRaw, verificationStatus: existing.verificationStatus, source: existing.source },
  });
  return { id: existing.id, registrationCode: existing.registrationCode, fullNameRaw: existing.fullNameRaw };
}

export async function updateRegistration(id: string, input: RegistrationEditInput, actorId: string): Promise<RegistrationRow> {
  const existing = await prisma.registration.findUnique({ where: { id } });
  if (!existing) throw new Error("Registration not found.");

  const raw = registrationToRaw(existing as unknown as Record<string, unknown>);
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) raw[key as FieldKey] = value;
  }

  const derived = buildRegistration(raw, existing.sourceRowIndex ?? 0, existing.importBatchId ?? "", actorId);
  const supplied = new Set(Object.entries(input).filter(([, value]) => value !== undefined).map(([key]) => key));
  const has = (key: FieldKey) => supplied.has(key);
  const updateData: Prisma.RegistrationUpdateInput = {};
  if (supplied.size) updateData.updatedById = actorId;

  if (supplied.has("fullName") && !(raw.fullName ?? "").trim()) throw new Error("Full name cannot be empty.");

  if (has("timestamp")) { updateData.submittedAtRaw = rawDb(raw.timestamp); updateData.submittedAt = derived.submittedAt; }
  if (has("email")) updateData.email = rawDb(raw.email);
  if (has("fullName")) { updateData.fullNameRaw = toProperName(rawDb(raw.fullName)); updateData.normalizedName = derived.normalizedName; }
  if (has("gender")) { updateData.genderRaw = rawDb(raw.gender); updateData.gender = derived.gender; }
  if (has("ageGroup")) { updateData.ageGroupRaw = rawDb(raw.ageGroup); updateData.ageGroup = derived.ageGroup; }
  if (has("contactNumber")) { updateData.contactRaw = rawDb(raw.contactNumber); updateData.normalizedPhone = derived.normalizedPhone; updateData.phoneHash = derived.phoneHash; }
  if (has("whatsappNumber")) { updateData.whatsappRaw = rawDb(raw.whatsappNumber); updateData.normalizedWhatsapp = derived.normalizedWhatsapp; }
  if (has("residentialArea")) updateData.residentialArea = rawDb(raw.residentialArea);
  if (has("localAssembly")) { updateData.localAssemblyRaw = rawDb(raw.localAssembly); updateData.normalizedLocalAssembly = derived.normalizedLocalAssembly; }
  if (has("district")) { updateData.districtRaw = rawDb(raw.district); updateData.normalizedDistrict = derived.normalizedDistrict; }
  if (has("regionGroup")) { updateData.regionGroupRaw = rawDb(raw.regionGroup); updateData.normalizedRegionGroup = derived.normalizedRegionGroup; }
  if (has("departmentUnit")) updateData.departmentUnit = rawDb(raw.departmentUnit);
  if (has("churchStatus")) { updateData.churchStatusRaw = rawDb(raw.churchStatus); updateData.churchStatus = derived.churchStatus; }
  if (has("intention")) updateData.intentionRaw = rawDb(raw.intention); if (has("intention")) updateData.intention = derived.intention;
  if (has("intention") || has("attendanceMode") || has("partialAttendanceDays")) updateData.attendanceMode = derived.attendanceMode;
  if (has("attendanceMode")) updateData.attendanceModeRaw = rawDb(raw.attendanceMode);
  if (has("partialAttendanceDays")) updateData.partialAttendanceDays = rawDb(raw.partialAttendanceDays);
  if (has("hasDependants")) { updateData.hasDependantsRaw = rawDb(raw.hasDependants); updateData.hasDependants = derived.hasDependants; updateData.dependantsCount = derived.dependantsCount; }
  if (has("dependantsCount")) updateData.dependantsCount = derived.dependantsCount;
  if (has("allergies")) { updateData.allergiesRaw = rawDb(raw.allergies); updateData.allergiesStatus = derived.allergiesStatus; }
  if (has("allergies") || has("allergensSpecified")) updateData.allergiesStatus = derived.allergiesStatus;
  if (has("allergensSpecified")) updateData.allergensSpecified = rawDb(raw.allergensSpecified);
  if (has("avoidances")) { updateData.avoidancesRaw = rawDb(raw.avoidances); updateData.avoidancesSpecified = rawDb(raw.avoidances); updateData.avoidanceStatus = derived.avoidanceStatus; }
  if (has("accommodation")) { updateData.accommodationRaw = rawDb(raw.accommodation); updateData.accommodationStatus = derived.accommodationStatus; }
  if (has("accommodation") || has("accommodationDetails")) updateData.accommodationStatus = derived.accommodationStatus;
  if (has("accommodationDetails")) updateData.accommodationDetails = rawDb(raw.accommodationDetails);
  if (has("assistance")) { updateData.assistanceRaw = rawDb(raw.assistance); updateData.assistanceStatus = derived.assistanceStatus; }
  if (has("assistance") || has("assistanceDetails")) updateData.assistanceStatus = derived.assistanceStatus;
  if (has("assistanceDetails")) updateData.assistanceDetails = rawDb(raw.assistanceDetails);

  let updated = existing;
  if (supplied.size) updated = await prisma.registration.update({ where: { id }, data: updateData });
  await logAudit({
    userId: actorId,
    action: "REGISTRATION_EDIT",
    entityType: "Registration",
    entityId: id,
    details: { changedFields: [...supplied], registrationCode: updated.registrationCode },
  });
  return serializeRegistration(updated);
}
