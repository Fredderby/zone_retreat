import { describe, expect, it } from "vitest";
import {
  computeAgeGroupBreakdown,
  computeAltarCallBreakdown,
  computeDayHeadcount,
  computeDayVerification,
  computeHeadcountRanges,
  computeMembershipBreakdown,
  computeVerifiedSummary,
  selectDailyHeadcountEntries,
  buildVerificationHeatmap,
} from "../../lib/reports";

describe("report verified summary", () => {
  const rows = [
    { gender: "MALE", category: "Adult" },
    { gender: "FEMALE", category: "Adult" },
    { gender: "FEMALE", category: "Youth" },
    { gender: "MALE", category: "Children" },
    { gender: "MALE", category: "Campus" },
    { gender: "UNKNOWN", category: "YPF" },
  ];

  it("returns overall and per-category verified counts with male/female breakdown", () => {
    const summary = computeVerifiedSummary(rows);
    expect(summary.total).toBe(6);
    expect(summary.male).toBe(3);
    expect(summary.female).toBe(2);
    expect(summary.byCategory.ADULT).toEqual({ total: 2, male: 1, female: 1 });
    expect(summary.byCategory.YOUTH).toEqual({ total: 1, male: 0, female: 1 });
    expect(summary.byCategory.CHILDREN).toEqual({ total: 1, male: 1, female: 0 });
    expect(summary.byCategory.CAMPUS).toEqual({ total: 1, male: 1, female: 0 });
  });
});

describe("report day verification", () => {
  it("counts verified records for the chosen day only, with gender split", () => {
    const rows = [
      { gender: "MALE", verifiedAt: "2026-12-25T09:00:00.000Z" },
      { gender: "FEMALE", verifiedAt: "2026-12-25T15:00:00.000Z" },
      { gender: "MALE", verifiedAt: "2026-12-26T09:00:00.000Z" },
      { gender: "FEMALE", verifiedAt: null },
    ];
    expect(computeDayVerification(rows, "2026-12-25")).toEqual({ date: "2026-12-25", total: 2, male: 1, female: 1 });
    expect(computeDayVerification(rows, "2026-12-24")).toEqual({ date: "2026-12-24", total: 0, male: 0, female: 0 });
  });
});

describe("verification heatmap", () => {
  it("builds group-by-day counts with male/female breakdown and totals", () => {
    const heatmap = buildVerificationHeatmap([
      { group: "Abeka-Lapaz", verifiedAt: "2026-12-25T09:00:00.000Z", gender: "MALE" },
      { group: "Abeka-Lapaz", verifiedAt: "2026-12-25T10:00:00.000Z", gender: "FEMALE" },
      { group: "abc", verifiedAt: "2026-12-26T10:00:00.000Z", gender: "MALE" },
      { group: "anyaa", verifiedAt: "2026-12-25T11:00:00.000Z", gender: "FEMALE" },
      { group: "anyaa", verifiedAt: null, gender: "FEMALE" },
    ]);
    const empty = { total: 0, male: 0, female: 0, other: 0 };
    expect(heatmap.days).toEqual(["2026-12-25", "2026-12-26"]);
    expect(heatmap.dayTotals).toEqual({
      "2026-12-25": { total: 3, male: 1, female: 2, other: 0 },
      "2026-12-26": { total: 1, male: 1, female: 0, other: 0 },
    });
    expect(heatmap.totals).toEqual({ total: 4, male: 2, female: 2, other: 0 });
    expect(heatmap.groups.map((g) => g.name)).toEqual(["Abeka-Lapaz", "abc", "anyaa"]);
    expect(heatmap.groups[0]).toMatchObject({ total: 2, male: 1, female: 1, cells: { "2026-12-25": { total: 2, male: 1, female: 1, other: 0 }, "2026-12-26": empty } });
    expect(heatmap.groups[1]).toMatchObject({ total: 1, male: 1, female: 0, cells: { "2026-12-25": empty, "2026-12-26": { total: 1, male: 1, female: 0, other: 0 } } });
    expect(heatmap.maxCell).toBe(2);
  });
});

describe("headcount ranges", () => {
  const base = { session: "S", message: "M", dayLabel: "Day 1", updatedAt: "2026-12-25T10:00:00.000Z" };
  it("deduplicates repeated message numbers per category/day by selecting one entry", () => {
    const selected = selectDailyHeadcountEntries([
      { ...base, id: "a", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 5", session: "Apologia", maleCount: 10, femaleCount: 5 },
      { ...base, id: "b", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 5", session: "Reality", maleCount: 12, femaleCount: 8 },
      { ...base, id: "c", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 6", session: "Evening", maleCount: 4, femaleCount: 6 },
    ]);
    expect(selected).toHaveLength(2);
    expect(selected.find((e) => e.messageNumber === "Msg 5")?.total).toBe(20);
    expect(selected.reduce((sum, e) => sum + e.total, 0)).toBe(30);
  });

  it("computes total headcount for a selected day with male/female and category breakdown", () => {
    const entries = [
      { ...base, id: "1", category: "ADULT", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", maleCount: 80, femaleCount: 70 },
      { ...base, id: "2", category: "ADULT", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 2", maleCount: 10, femaleCount: 10 },
      { ...base, id: "3", category: "YOUTH", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", maleCount: 20, femaleCount: 20 },
      { ...base, id: "4", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 5", maleCount: 10, femaleCount: 5 },
      { ...base, id: "5", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 5", maleCount: 12, femaleCount: 8 },
      { ...base, id: "6", category: "ADULT", date: "2026-12-26", dayLabel: "Day 3", messageNumber: "Msg 1", maleCount: 100, femaleCount: 100 },
    ];
    const day = computeDayHeadcount(entries, "2026-12-25");
    expect(day).toMatchObject({ date: "2026-12-25", total: 230, male: 122, female: 108 });
    expect(day.byCategory.ADULT).toEqual({ total: 170, male: 90, female: 80 });
    expect(day.byCategory.YOUTH).toEqual({ total: 40, male: 20, female: 20 });
    expect(day.byCategory.CAMPUS).toEqual({ total: 20, male: 12, female: 8 });
    expect(day.byCategory.CHILDREN).toEqual({ total: 0, male: 0, female: 0 });
    expect(computeDayHeadcount(entries, "2026-12-24")).toMatchObject({ total: 0, male: 0, female: 0 });
  });

  it("computes min and max daily headcount independently for each category", () => {
    const entries = [
      { ...base, id: "1", category: "ADULT", date: "2026-12-24", messageNumber: "Msg 1", maleCount: 50, femaleCount: 50 },
      { ...base, id: "2", category: "ADULT", date: "2026-12-25", messageNumber: "Msg 1", maleCount: 80, femaleCount: 70 },
      { ...base, id: "3", category: "ADULT", date: "2026-12-25", messageNumber: "Msg 2", maleCount: 10, femaleCount: 10 },
      { ...base, id: "4", category: "YOUTH", date: "2026-12-25", messageNumber: "Msg 1", maleCount: 20, femaleCount: 20 },
    ] as const;
    const ranges = computeHeadcountRanges(entries.map((e) => ({ ...e })));
    expect(ranges.ADULT).toMatchObject({ min: 100, max: 170, days: 2, minDate: "2026-12-24", maxDate: "2026-12-25" });
    expect(ranges.YOUTH).toMatchObject({ min: 40, max: 40, days: 1 });
    expect(ranges.CHILDREN).toBeNull();
    expect(ranges.CAMPUS).toBeNull();
  });
});

describe("membership breakdown", () => {
  it("treats every department role except Non-Member as a Member", () => {
    const breakdown = computeMembershipBreakdown([
      { departmentUnit: "Member" },
      { departmentUnit: "Choristor" },
      { departmentUnit: "Children Ministry" },
      { departmentUnit: "" },
      { departmentUnit: null },
      { departmentUnit: "Non-Member" },
      { departmentUnit: "non member" },
    ]);
    expect(breakdown).toEqual({ members: 5, nonMembers: 2, total: 7 });
  });
});

describe("altar call breakdown", () => {
  const base = { session: "S", message: "M", dayLabel: "Day 1", updatedAt: "2026-12-25T10:00:00.000Z" };
  it("totals altar call male and female responses by category and day without double counting repeated messages", () => {
    const breakdown = computeAltarCallBreakdown([
      { ...base, id: "a", category: "CAMPUS", date: "2026-12-25", messageNumber: "Msg 5", maleCount: 10, femaleCount: 5, altarCallMale: 1, altarCallFemale: 2 },
      { ...base, id: "b", category: "CAMPUS", date: "2026-12-25", messageNumber: "Msg 5", maleCount: 12, femaleCount: 8, altarCallMale: 3, altarCallFemale: 4 },
      { ...base, id: "c", category: "ADULT", date: "2026-12-25", messageNumber: "Msg 1", maleCount: 50, femaleCount: 40, altarCallMale: 4, altarCallFemale: 6 },
      { ...base, id: "d", category: "YOUTH", date: "2026-12-24", messageNumber: "Msg 1", maleCount: 20, femaleCount: 10, altarCallMale: 2, altarCallFemale: 1 },
      { ...base, id: "e", category: "ADULT", date: "2026-12-26", messageNumber: "Msg 2", maleCount: 30, femaleCount: 20, altarCallMale: 5, altarCallFemale: 2 },
    ]);
    expect(breakdown.male).toBe(14);
    expect(breakdown.female).toBe(13);
    expect(breakdown.total).toBe(27);
    expect(breakdown.byCategory.CAMPUS).toEqual({ male: 3, female: 4, total: 7 });
    expect(breakdown.byCategory.ADULT).toEqual({ male: 9, female: 8, total: 17 });
    expect(breakdown.byCategory.YOUTH).toEqual({ male: 2, female: 1, total: 3 });
    expect(breakdown.byDay).toEqual([
      { date: "2026-12-24", male: 2, female: 1, total: 3 },
      { date: "2026-12-25", male: 7, female: 10, total: 17 },
      { date: "2026-12-26", male: 5, female: 2, total: 7 },
    ]);
  });
});

describe("age group breakdown", () => {
  it("groups verified attendees by age group with shares", () => {
    const rows = [{ ageGroup: "41-60 years" }, { ageGroup: "41-60 years" }, { ageGroup: "26-40 years" }, { ageGroup: null }];
    expect(computeAgeGroupBreakdown(rows)).toEqual([
      { name: "41-60 years", count: 2, percent: 50 },
      { name: "26-40 years", count: 1, percent: 25 },
      { name: "Not specified", count: 1, percent: 25 },
    ]);
  });
});
