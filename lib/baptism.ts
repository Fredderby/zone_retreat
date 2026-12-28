import { z } from "zod";
import { HEADCOUNT_CATEGORIES, type HeadcountCategory } from "./headcount-data";

const countField = z.number().int("Counts must be whole numbers.").min(0, "Counts cannot be negative.").max(100000, "Count is too large.");

export const baptismCountsSchema = z.object({
  maleCount: countField,
  femaleCount: countField,
});

export const baptismSubmitSchema = z.object({
  ADULT: baptismCountsSchema,
  YOUTH: baptismCountsSchema,
  CHILDREN: baptismCountsSchema,
  CAMPUS: baptismCountsSchema,
});

export type BaptismCounts = z.infer<typeof baptismCountsSchema>;
export type BaptismSubmit = z.infer<typeof baptismSubmitSchema>;
export type BaptismEntryLike = { category: HeadcountCategory | string; maleCount: number; femaleCount: number };

export const BAPTISM_CATEGORIES = HEADCOUNT_CATEGORIES.map((entry) => entry.key) as HeadcountCategory[];

export const EMPTY_BAPTISM: BaptismSubmit = {
  ADULT: { maleCount: 0, femaleCount: 0 },
  YOUTH: { maleCount: 0, femaleCount: 0 },
  CHILDREN: { maleCount: 0, femaleCount: 0 },
  CAMPUS: { maleCount: 0, femaleCount: 0 },
};
