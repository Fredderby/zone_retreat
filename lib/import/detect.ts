import { createHash } from "node:crypto";
import type { ReviewType } from "@/generated/prisma/client";
import { normalizeName, normalizePhone, type FieldKey } from "../normalize";

export type NormalizedRow = {
  sourceRowIndex: number;
  raw: Record<FieldKey, string>;
  fullNameRaw: string;
  normalizedName: string;
  contactRaw: string;
  normalizedPhone: string | null;
};

export type Classification = {
  outcome: "INSERT" | "EXACT_DUPLICATE" | "HOLD";
  reviewType?: ReviewType;
  existingRegistrationId?: string;
};

export type DuplicateIndex = {
  byNamePhone: Map<string, string>;
  byPhone: Map<string, string>;
  byName: Map<string, string>;
};

export function emptyDuplicateIndex(): DuplicateIndex {
  return { byNamePhone: new Map(), byPhone: new Map(), byName: new Map() };
}

export function namePhoneKey(normalizedName: string, normalizedPhone: string): string {
  return `${normalizedName}\u0000${normalizedPhone}`;
}

export function addInserted(index: DuplicateIndex, normalizedName: string, normalizedPhone: string | null, id: string): void {
  if (!index.byName.has(normalizedName)) index.byName.set(normalizedName, id);
  if (normalizedPhone) {
    if (!index.byPhone.has(normalizedPhone)) index.byPhone.set(normalizedPhone, id);
    index.byNamePhone.set(namePhoneKey(normalizedName, normalizedPhone), id);
  }
}

export function classifyRow(candidate: NormalizedRow, index: DuplicateIndex): Classification {
  const { normalizedName, normalizedPhone } = candidate;
  if (!normalizedName) return { outcome: "HOLD", reviewType: "MISSING_CONTACT" }; // invalid rows are filtered earlier; safe hold
  if (!normalizedPhone) return { outcome: "HOLD", reviewType: "MISSING_CONTACT", existingRegistrationId: index.byName.get(normalizedName) };

  const exactKey = namePhoneKey(normalizedName, normalizedPhone);
  const exact = index.byNamePhone.get(exactKey);
  if (exact) return { outcome: "EXACT_DUPLICATE", existingRegistrationId: exact };

  const phoneMatch = index.byPhone.get(normalizedPhone);
  if (phoneMatch) return { outcome: "HOLD", reviewType: "SAME_CONTACT_DIFF_NAME", existingRegistrationId: phoneMatch };

  const nameMatch = index.byName.get(normalizedName);
  if (nameMatch) return { outcome: "HOLD", reviewType: "SAME_NAME_DIFF_CONTACT", existingRegistrationId: nameMatch };

  return { outcome: "INSERT" };
}

export function toNormalizedRow(values: Record<FieldKey, string>, sourceRowIndex: number): NormalizedRow {
  return {
    sourceRowIndex,
    raw: values,
    fullNameRaw: values.fullName?.trim() ?? "",
    normalizedName: normalizeName(values.fullName),
    contactRaw: values.contactNumber ?? "",
    normalizedPhone: normalizePhone(values.contactNumber),
  };
}

export function phoneHash(phone: string): string {
  return createHash("sha256").update(phone).digest("hex");
}
