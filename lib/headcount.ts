import { z } from "zod";
import { findHeadcountMessage, HEADCOUNT_CATEGORIES, type HeadcountCategory } from "./headcount-data";

export { HEADCOUNT_CATEGORIES };
export type { HeadcountCategory };

export const HEADCOUNT_CATEGORY_KEYS = HEADCOUNT_CATEGORIES.map((category) => category.key) as ["ADULT", "YOUTH", "CHILDREN", "CAMPUS"];

const countField = z.number().int("Counts must be whole numbers.").min(0, "Counts cannot be negative.").max(100000, "Count is too large.");

export const headcountEntrySchema = z.object({
  category: z.enum(["ADULT", "YOUTH", "CHILDREN", "CAMPUS"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date."),
  session: z.string().trim().min(1).max(128),
  message: z.string().trim().min(1).max(255),
  dayLabel: z.string().trim().min(1).max(16),
  messageNumber: z.string().trim().min(1).max(16),
  maleCount: countField,
  femaleCount: countField,
  altarCallMale: countField,
  altarCallFemale: countField,
  strikingTestimony: z.string().trim().max(50, "Striking testimony must be 50 characters or fewer.").optional().nullable(),
});

export type HeadcountEntryInput = z.infer<typeof headcountEntrySchema>;

export function validateHeadcountMessage(input: HeadcountEntryInput): string | null {
  const option = findHeadcountMessage(input.category, { session: input.session, message: input.message, messageNumber: input.messageNumber, dayLabel: input.dayLabel });
  return option ? null : "Select a message from this category’s programme.";
}

export function parseHeadcountCategory(value: string | null | undefined): HeadcountCategory {
  return value === "YOUTH" || value === "CHILDREN" || value === "CAMPUS" ? value : "ADULT";
}

export function headcountLabel(category: HeadcountCategory): string {
  return HEADCOUNT_CATEGORIES.find((entry) => entry.key === category)?.singular ?? "Adult";
}
