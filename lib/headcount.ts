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
  visitorMale: countField.default(0),
  visitorFemale: countField.default(0),
  strikingTestimony: z.string().trim().max(50, "Striking testimony must be 50 characters or fewer.").optional().nullable(),
});

export type HeadcountEntryInput = z.infer<typeof headcountEntrySchema>;

export function validateHeadcountMessage(input: z.input<typeof headcountEntrySchema>): string | null {
  const option = findHeadcountMessage(input.category, { session: input.session, message: input.message, messageNumber: input.messageNumber, dayLabel: input.dayLabel });
  return option ? null : "Select a message from this category’s programme.";
}

export function parseHeadcountCategory(value: string | null | undefined): HeadcountCategory {
  return value === "YOUTH" || value === "CHILDREN" || value === "CAMPUS" ? value : "ADULT";
}

export function headcountLabel(category: HeadcountCategory): string {
  return HEADCOUNT_CATEGORIES.find((entry) => entry.key === category)?.singular ?? "Adult";
}

export type HeadcountPeakRow = {
  category: HeadcountCategory;
  date: string;
  session: string;
  message: string;
  dayLabel: string;
  messageNumber: string;
  maleCount: number;
  femaleCount: number;
};
export type HeadcountPeak = { total: number; male: number; female: number; date: string; session: string; message: string; dayLabel: string; messageNumber: string };
export type HeadcountPeaks = Record<HeadcountCategory, HeadcountPeak | null>;

export function computeHeadcountPeaks(rows: HeadcountPeakRow[]): HeadcountPeaks {
  const peaks: HeadcountPeaks = { ADULT: null, YOUTH: null, CHILDREN: null, CAMPUS: null };
  for (const row of rows) {
    const total = row.maleCount + row.femaleCount;
    const current = peaks[row.category];
    if (!current || total > current.total) {
      peaks[row.category] = { total, male: row.maleCount, female: row.femaleCount, date: row.date, session: row.session, message: row.message, dayLabel: row.dayLabel, messageNumber: row.messageNumber };
    }
  }
  return peaks;
}
