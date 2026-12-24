import { z } from "zod";
import { FIELD_KEYS, type FieldKey } from "./normalize";

export const EVENT_GROUPS = [
  "Abeka-Lapaz",
  "Ablekuma",
  "Accra New Town",
  "Adabraka",
  "Dansoman",
  "Odorkor",
  "Laterbiokorshie",
  "Anyaa",
  "Burma Camp",
  "Labone",
] as const;

export const EVENT_AGE_GROUPS = [
  "Below 12 years",
  "12–17 years",
  "18–25 years",
  "26–40 years",
  "41–60 years",
  "Above 60 years",
] as const;

export const EVENT_ROLE_STATUSES = [
  "Choristor",
  "Member",
  "Pastor",
  "House Fellowship Teacher",
  "Kitchen Support",
  "Administrative Support",
  "PA Support",
  "Leader",
  "Women Leader",
  "Women Coordinator",
  "Usher",
  "Children Ministry",
  "Welfare",
  "Youth Ministry",
  "Interpreter",
  "Non-Member",
] as const;

export const EVENT_CATEGORIES = ["Adult", "Youth", "Children", "Campus", "YPF"] as const;
export const EVENT_GENDERS = [["MALE", "male"], ["FEMALE", "female"]] as const;
export const EVENT_POINT_REGISTRATION_START_DATE = "2026-12-20";

function padDatePart(value: number): string { return String(value).padStart(2, "0"); }
export function isEventPointRegistrationOpen(now: Date = new Date()): boolean {
  const localDate = `${now.getFullYear()}-${padDatePart(now.getMonth() + 1)}-${padDatePart(now.getDate())}`;
  return localDate >= EVENT_POINT_REGISTRATION_START_DATE;
}

export const EVENT_CHILD_AGE_GROUP = "Below 12 years";
export function requiresEventContact(ageGroup: string): boolean { return ageGroup !== EVENT_CHILD_AGE_GROUP; }

const eventRegistrationBaseFields = z.object({
  fullName: z.string().trim().min(1, "Full name is required.").max(255),
  contact: z.string().trim().max(64),
  gender: z.enum(["MALE", "FEMALE"]),
  group: z.enum(EVENT_GROUPS),
  ageGroup: z.enum(EVENT_AGE_GROUPS),
  roleStatus: z.enum(EVENT_ROLE_STATUSES),
  category: z.enum(EVENT_CATEGORIES),
});

function enforceEventContact(data: { ageGroup: string; contact: string }, ctx: z.RefinementCtx) {
  if (requiresEventContact(data.ageGroup) && !data.contact) {
    ctx.addIssue({ code: "custom", path: ["contact"], message: "Contact number is required." });
  }
}

export const eventRegistrationSchema = eventRegistrationBaseFields
  .extend({ attendeeOnSite: z.boolean().optional().default(false) })
  .superRefine((data, ctx) => enforceEventContact(data, ctx));

export const publicEventRegistrationSchema = eventRegistrationBaseFields
  .extend({
    website: z.string().max(0).optional().default(""),
    formStartedAt: z.number().optional(),
  })
  .superRefine((data, ctx) => enforceEventContact(data, ctx));

export type EventRegistrationInput = z.infer<typeof eventRegistrationSchema>;

export function eventRegistrationToRaw(data: EventRegistrationInput): Record<FieldKey, string> {
  const raw = Object.fromEntries(FIELD_KEYS.map((key) => [key, ""])) as Record<FieldKey, string>;
  return {
    ...raw,
    fullName: data.fullName.trim(),
    contactNumber: data.contact,
    gender: data.gender === "FEMALE" ? "Female" : "Male",
    ageGroup: data.ageGroup,
    regionGroup: data.group,
    departmentUnit: data.roleStatus,
    churchStatus: data.category,
  };
}
