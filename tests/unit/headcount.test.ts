import { describe, expect, it } from "vitest";
import { HEADCOUNT_CATEGORIES, HEADCOUNT_MESSAGES, findHeadcountMessage } from "../../lib/headcount-data";
import { headcountEntrySchema, computeHeadcountPeaks, validateHeadcountMessage } from "../../lib/headcount";
import { PERMISSIONS } from "../../lib/rbac";
import { visibleNavigationGroups } from "../../components/layout/navigation";

const valid = {
  category: "YOUTH" as const,
  date: "2026-12-25",
  session: "Morning Message",
  message: "Jesus, the Saviour of all People",
  dayLabel: "Day 2",
  messageNumber: "Msg 2",
  maleCount: 120,
  femaleCount: 135,
  altarCallMale: 12,
  altarCallFemale: 18,
  visitorMale: 3,
  visitorFemale: 5,
  strikingTestimony: "Many came forward in repentance",
};

describe("headcount workbook data", () => {
  it("preserves all four worksheet categories and their message counts", () => {
    expect(HEADCOUNT_CATEGORIES.map((category) => category.label)).toEqual(["Adult", "Youth", "Children", "Campus"]);
    expect(HEADCOUNT_MESSAGES.ADULT).toHaveLength(23);
    expect(HEADCOUNT_MESSAGES.YOUTH).toHaveLength(24);
    expect(HEADCOUNT_MESSAGES.CHILDREN).toHaveLength(23);
    expect(HEADCOUNT_MESSAGES.CAMPUS).toHaveLength(26);
    for (const options of Object.values(HEADCOUNT_MESSAGES)) {
      for (const option of options) {
        expect(option.date).toMatch(/^2026-12-2[4-8]$/);
        expect(option.session.length).toBeGreaterThan(0);
        expect(option.message.length).toBeGreaterThan(0);
        expect(option.message.length).toBeLessThanOrEqual(255);
        expect(option.dayLabel).toMatch(/^Day [1-5]$/);
        expect(option.messageNumber).toMatch(/^Msg \d+$/);
      }
      expect(new Set(options.map((o) => `${o.date}|${o.session}|${o.message}`)).size).toBe(options.length);
    }
  });

  it("keeps category-specific messages distinct", () => {
    expect(findHeadcountMessage("YOUTH", { session: "Morning Message", message: "Jesus, the Saviour of all People", messageNumber: "Msg 2", dayLabel: "Day 2" })?.id).toBe("youth-3");
    expect(findHeadcountMessage("ADULT", { session: "Morning Message", message: "Jesus, the Saviour of all People", messageNumber: "Msg 2", dayLabel: "Day 2" })).toBeUndefined();
    expect(findHeadcountMessage("CHILDREN", { session: "Activity", message: "Bible Games 1, Book Reading, Bible Spelling Bee, Special Prayers", messageNumber: "Msg 5", dayLabel: "Day 2" })?.id).toBe("children-6");
    expect(findHeadcountMessage("CAMPUS", { session: "Apologia", message: "Is genuine conversion still real?", messageNumber: "Msg 5", dayLabel: "Day 2" })?.id).toBe("campus-6");
  });
});

describe("headcount entry validation", () => {
  it("accepts a valid youth entry and validates its workbook message", () => {
    expect(headcountEntrySchema.parse(valid)).toEqual(valid);
    expect(validateHeadcountMessage(valid)).toBeNull();
  });

  it("rejects messages from another category, overflow testimony, and negative counts", () => {
    expect(validateHeadcountMessage({ ...valid, message: "The transformed life through faith in Jesus our Saviour" })).toMatch(/programme/);
    expect(headcountEntrySchema.safeParse({ ...valid, strikingTestimony: "x".repeat(51) }).success).toBe(false);
    expect(headcountEntrySchema.safeParse({ ...valid, strikingTestimony: "x".repeat(50) }).success).toBe(true);
    expect(headcountEntrySchema.safeParse({ ...valid, maleCount: -1 }).success).toBe(false);
    expect(headcountEntrySchema.safeParse({ ...valid, femaleCount: 1.5 }).success).toBe(false);
    expect(headcountEntrySchema.safeParse({ ...valid, date: "25/12/2026" }).success).toBe(false);
  });
});

describe("headcount peaks", () => {
  it("picks the maximum male+female session total for each category independently", () => {
    const base = { date: "2026-12-25", session: "Morning Message", message: "M", dayLabel: "Day 2", messageNumber: "Msg 2" };
    const peaks = computeHeadcountPeaks([
      { ...base, category: "ADULT", message: "A1", maleCount: 100, femaleCount: 120 },
      { ...base, category: "ADULT", message: "A2", maleCount: 120, femaleCount: 135 },
      { ...base, category: "ADULT", message: "A3", maleCount: 80, femaleCount: 90 },
      { ...base, category: "YOUTH", message: "Y1", maleCount: 50, femaleCount: 60 },
      { ...base, category: "YOUTH", message: "Y2", maleCount: 40, femaleCount: 80 },
      { ...base, category: "CAMPUS", message: "C1", maleCount: 10, femaleCount: 20 },
      { ...base, category: "CAMPUS", message: "C2", maleCount: 0, femaleCount: 0 },
    ]);
    expect(peaks.ADULT).toMatchObject({ total: 255, male: 120, female: 135, message: "A2" });
    expect(peaks.YOUTH).toMatchObject({ total: 120, male: 40, female: 80, message: "Y2" });
    expect(peaks.CHILDREN).toBeNull();
    expect(peaks.CAMPUS).toMatchObject({ total: 30, male: 10, female: 20, message: "C1" });
  });
});

describe("headcount access", () => {
  it("grants headcount to admins/officers but not verifiers", () => {
    expect(PERMISSIONS.SUPER_ADMIN).toContain("headcount:read");
    expect(PERMISSIONS.ADMIN).toContain("headcount:write");
    expect(PERMISSIONS.REGISTRATION_OFFICER).toContain("headcount:write");
    expect(PERMISSIONS.VERIFIER).not.toContain("headcount:read");
    expect(PERMISSIONS.VERIFIER).not.toContain("headcount:write");
  });

  it("shows Headcount in navigation only with headcount permission, after Verification", () => {
    const hrefs = visibleNavigationGroups(["dashboard:read", "headcount:read"]).flatMap((group) => group.items).map((item) => item.href);
    expect(hrefs).toEqual(["/dashboard", "/headcount"]);
    const verifierHrefs = visibleNavigationGroups([...PERMISSIONS.VERIFIER]).flatMap((group) => group.items).map((item) => item.href);
    expect(verifierHrefs).toEqual(["/dashboard", "/registrations", "/event-registration", "/verification"]);
  });
});
