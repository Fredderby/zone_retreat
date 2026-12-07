import { z } from "zod";
import { FIELD_KEYS, type FieldKey } from "../normalize";

export const registrationFieldSchemas: Record<FieldKey, z.ZodTypeAny> = {
  timestamp: z.string(),
  email: z.string().email().or(z.string().max(0)),
  fullName: z.string().trim().min(1).max(255),
  gender: z.string(),
  ageGroup: z.string(),
  contactNumber: z.string(),
  whatsappNumber: z.string(),
  residentialArea: z.string(),
  localAssembly: z.string(),
  district: z.string(),
  regionGroup: z.string(),
  departmentUnit: z.string(),
  churchStatus: z.string(),
  intention: z.string(),
  attendanceMode: z.string(),
  partialAttendanceDays: z.string(),
  hasDependants: z.string(),
  dependantsCount: z.string().refine((v) => v === "" || /^\d+$/.test(v), "Enter a whole number of dependants."),
  allergies: z.string(),
  allergensSpecified: z.string(),
  avoidances: z.string(),
  accommodation: z.string(),
  accommodationDetails: z.string(),
  assistance: z.string(),
  assistanceDetails: z.string(),
};

export const registrationEditSchema = z.object({
  timestamp: z.string().optional(),
  email: z.union([z.string().email(), z.string().max(0)]).optional(),
  fullName: z.string().trim().min(1).max(255).optional(),
  gender: z.string().optional(),
  ageGroup: z.string().optional(),
  contactNumber: z.string().optional(),
  whatsappNumber: z.string().optional(),
  residentialArea: z.string().optional(),
  localAssembly: z.string().optional(),
  district: z.string().optional(),
  regionGroup: z.string().optional(),
  departmentUnit: z.string().optional(),
  churchStatus: z.string().optional(),
  intention: z.string().optional(),
  attendanceMode: z.string().optional(),
  partialAttendanceDays: z.string().optional(),
  hasDependants: z.string().optional(),
  dependantsCount: z.string().refine((v) => v === "" || /^\d+$/.test(v), "Enter a whole number").optional(),
  allergies: z.string().optional(),
  allergensSpecified: z.string().optional(),
  avoidances: z.string().optional(),
  accommodation: z.string().optional(),
  accommodationDetails: z.string().optional(),
  assistance: z.string().optional(),
  assistanceDetails: z.string().optional(),
});

export type RegistrationEditInput = z.infer<typeof registrationEditSchema>;

export const listParamsSchema = z.object({
  q: z.string().optional(),
  gender: z.string().optional(),
  ageGroup: z.string().optional(),
  region: z.string().optional(),
  district: z.string().optional(),
  assembly: z.string().optional(),
  churchStatus: z.string().optional(),
  verified: z.enum(["all", "verified", "unverified"]).optional(),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export type ListParams = z.infer<typeof listParamsSchema>;

export function registrationToRaw(reg: Record<string, unknown>): Record<FieldKey, string> {
  const raw = Object.fromEntries(FIELD_KEYS.map((k) => [k, ""])) as Record<FieldKey, string>;
  raw.timestamp = String(reg.submittedAtRaw ?? reg.submittedAt ?? "");
  raw.email = String(reg.email ?? "");
  raw.fullName = String(reg.fullNameRaw ?? reg.normalizedName ?? "");
  raw.gender = String(reg.genderRaw ?? reg.gender ?? "");
  raw.ageGroup = String(reg.ageGroupRaw ?? reg.ageGroup ?? "");
  raw.contactNumber = String(reg.contactRaw ?? reg.normalizedPhone ?? "");
  raw.whatsappNumber = String(reg.whatsappRaw ?? reg.normalizedWhatsapp ?? "");
  raw.residentialArea = String(reg.residentialArea ?? "");
  raw.localAssembly = String(reg.localAssemblyRaw ?? reg.normalizedLocalAssembly ?? "");
  raw.district = String(reg.districtRaw ?? reg.normalizedDistrict ?? "");
  raw.regionGroup = String(reg.regionGroupRaw ?? reg.normalizedRegionGroup ?? "");
  raw.departmentUnit = String(reg.departmentUnit ?? "");
  raw.churchStatus = String(reg.churchStatusRaw ?? reg.churchStatus ?? "");
  raw.intention = String(reg.intentionRaw ?? reg.intention ?? "");
  raw.attendanceMode = String(reg.attendanceModeRaw ?? reg.attendanceMode ?? "");
  raw.partialAttendanceDays = String(reg.partialAttendanceDays ?? "");
  raw.hasDependants = String(reg.hasDependantsRaw ?? reg.hasDependants ?? "");
  raw.dependantsCount = reg.dependantsCount == null ? "" : String(reg.dependantsCount);
  raw.allergies = String(reg.allergiesRaw ?? reg.allergiesStatus ?? "");
  raw.allergensSpecified = String(reg.allergensSpecified ?? "");
  raw.avoidances = String(reg.avoidancesRaw ?? reg.avoidanceStatus ?? "");
  raw.accommodation = String(reg.accommodationRaw ?? reg.accommodationStatus ?? "");
  raw.accommodationDetails = String(reg.accommodationDetails ?? "");
  raw.assistance = String(reg.assistanceRaw ?? reg.assistanceStatus ?? "");
  raw.assistanceDetails = String(reg.assistanceDetails ?? "");
  return raw;
}
