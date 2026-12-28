import { describe, expect, it } from "vitest";
import { EMPTY_BAPTISM, baptismSubmitSchema } from "../../lib/baptism";
import { computeBaptismBreakdown } from "../../lib/reports";

describe("baptism validation", () => {
  it("requires non-negative whole numbers for all four categories", () => {
    expect(baptismSubmitSchema.safeParse(EMPTY_BAPTISM).success).toBe(true);
    expect(baptismSubmitSchema.safeParse({
      ...EMPTY_BAPTISM,
      ADULT: { maleCount: 12, femaleCount: 18 },
      CAMPUS: { maleCount: 3, femaleCount: 4 },
    }).success).toBe(true);
    expect(baptismSubmitSchema.safeParse({
      ...EMPTY_BAPTISM,
      YOUTH: { maleCount: -1, femaleCount: 0 },
    }).success).toBe(false);
    expect(baptismSubmitSchema.safeParse({
      ...EMPTY_BAPTISM,
      CHILDREN: { maleCount: 1.5, femaleCount: 0 },
    }).success).toBe(false);
  });
});

describe("baptism breakdown", () => {
  it("sums gender totals across all categories", () => {
    const breakdown = computeBaptismBreakdown([
      { category: "ADULT", maleCount: 10, femaleCount: 12 },
      { category: "YOUTH", maleCount: 4, femaleCount: 6 },
      { category: "CAMPUS", maleCount: 2, femaleCount: 3 },
      { category: "CHILDREN", maleCount: 5, femaleCount: 1 },
      { category: "UNKNOWN", maleCount: 99, femaleCount: 99 },
    ]);
    expect(breakdown).toEqual({
      male: 21,
      female: 22,
      total: 43,
      byCategory: {
        ADULT: { male: 10, female: 12, total: 22 },
        YOUTH: { male: 4, female: 6, total: 10 },
        CHILDREN: { male: 5, female: 1, total: 6 },
        CAMPUS: { male: 2, female: 3, total: 5 },
      },
    });
  });
});
