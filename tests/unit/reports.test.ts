import { describe, expect, it } from "vitest";
import {
  computeAgeGroupBreakdown,
  computeAltarCallBreakdown,
  computeDailyCategoryVerification,
  computeDailyHeadcountGender,
  computeDailyHighestHeadcount,
  computeDailyNonMembers,
  computeDayHeadcount,
  computeDayVerification,
  computeHeadcountRanges,
  computeMembershipBreakdown,
  computeDailyNonMembersBreakdown,
  computeVerifiedSummary,
  selectDailyHeadcountEntries,
  buildGroupCategoryBreakdown,
  buildVerificationHeatmap,
  REPORT_CATEGORIES,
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

describe("group category breakdown", () => {
  it("organises verified gender totals by group and category", () => {
    const result = buildGroupCategoryBreakdown([
      { group: "Anyaa", category: "Adult", gender: "MALE" },
      { group: "Anyaa", category: "Adult", gender: "FEMALE" },
      { group: "Anyaa", category: "Youth", gender: "FEMALE" },
      { group: "Anyaa", category: "YPF", gender: "MALE" },
      { group: "Ablekuma", category: "Children", gender: "MALE" },
      { group: null, category: "Campus", gender: null },
    ]);
    expect(result.groups.map((g) => g.name)).toEqual(["Anyaa", "Ablekuma", "Not specified"]);
    expect(result.groups[0]).toMatchObject({ total: 4, male: 2, female: 2 });
    expect(result.groups[0]?.byCategory.ADULT).toEqual({ total: 2, male: 1, female: 1, other: 0 });
    expect(result.groups[0]?.byCategory.YOUTH).toEqual({ total: 1, male: 0, female: 1, other: 0 });
    expect(result.totals).toEqual({ total: 6, male: 3, female: 2, other: 1 });
    expect(result.byCategory.CAMPUS).toEqual({ total: 1, male: 0, female: 0, other: 1 });
    expect(result.uncategorized).toBe(1);
    expect(result.maxCell).toBe(2);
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

  it("computes highest daily headcount for a selected day with male/female and category breakdown", () => {
    const entries = [
      { ...base, id: "1", category: "ADULT", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", maleCount: 80, femaleCount: 70 },
      { ...base, id: "2", category: "ADULT", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 2", maleCount: 10, femaleCount: 10 },
      { ...base, id: "3", category: "YOUTH", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", maleCount: 20, femaleCount: 20 },
      { ...base, id: "4", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 5", maleCount: 10, femaleCount: 5 },
      { ...base, id: "5", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 5", maleCount: 12, femaleCount: 8 },
      { ...base, id: "6", category: "ADULT", date: "2026-12-26", dayLabel: "Day 3", messageNumber: "Msg 1", maleCount: 100, femaleCount: 100 },
    ];
    const day = computeDayHeadcount(entries, "2026-12-25");
    expect(day).toMatchObject({ date: "2026-12-25", total: 210, male: 112, female: 98 });
    expect(day.byCategory.ADULT).toEqual({ total: 150, male: 80, female: 70 });
    expect(day.byCategory.YOUTH).toEqual({ total: 40, male: 20, female: 20 });
    expect(day.byCategory.CAMPUS).toEqual({ total: 20, male: 12, female: 8 });
    expect(day.byCategory.CHILDREN).toEqual({ total: 0, male: 0, female: 0 });
    expect(computeDayHeadcount(entries, "2026-12-24")).toMatchObject({ total: 0, male: 0, female: 0 });
    const chartDay = computeDailyHighestHeadcount(entries).find((row) => row.date === "2026-12-25");
    expect(day.total).toBe(chartDay?.total);
    expect(chartDay).toBeTruthy();
    const chartCategories = chartDay!.byCategory;
    expect(day.male).toBe(chartCategories.ADULT.male + chartCategories.YOUTH.male + chartCategories.CHILDREN.male + chartCategories.CAMPUS.male);
    expect(day.female).toBe(chartCategories.ADULT.female + chartCategories.YOUTH.female + chartCategories.CHILDREN.female + chartCategories.CAMPUS.female);
  });

  it("picks each category's highest message per day and sums categories into a daily total", () => {
    const entries = [
      { ...base, id: "a1", category: "ADULT", date: "2026-12-24", dayLabel: "Day 1", messageNumber: "Msg 1", session: "Faith Clinic", maleCount: 100, femaleCount: 50 },
      { ...base, id: "a2", category: "ADULT", date: "2026-12-24", dayLabel: "Day 1", messageNumber: "Msg 2", session: "Evening", maleCount: 80, femaleCount: 90 },
      { ...base, id: "y1", category: "YOUTH", date: "2026-12-24", dayLabel: "Day 1", messageNumber: "Msg 1", session: "Youth", maleCount: 30, femaleCount: 40 },
      { ...base, id: "b1", category: "ADULT", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", session: "Morning", maleCount: 120, femaleCount: 130 },
      { ...base, id: "b2", category: "ADULT", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 2", session: "Evening", maleCount: 100, femaleCount: 100 },
      { ...base, id: "c1", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 5", session: "Apologia", maleCount: 10, femaleCount: 5 },
      { ...base, id: "c2", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 5", session: "Reality", maleCount: 12, femaleCount: 8 },
      { ...base, id: "c3", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 6", session: "Evening", maleCount: 30, femaleCount: 25 },
      { ...base, id: "y2", category: "YOUTH", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", session: "Youth", maleCount: 60, femaleCount: 50 },
      { ...base, id: "ch1", category: "CHILDREN", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", session: "Children", maleCount: 40, femaleCount: 35 },
    ];
    const days = computeDailyHighestHeadcount(entries);
    expect(days.map((d) => d.date)).toEqual(["2026-12-24", "2026-12-25"]);
    expect(days[0]).toMatchObject({ date: "2026-12-24", dayLabel: "Day 1", total: 240 });
    expect(days[0]?.byCategory.ADULT).toMatchObject({ total: 170, male: 80, female: 90, messageNumber: "Msg 2" });
    expect(days[0]?.byCategory.YOUTH).toMatchObject({ total: 70 });
    expect(days[0]?.byCategory.CHILDREN.total).toBe(0);
    expect(days[1]).toMatchObject({ date: "2026-12-25", dayLabel: "Day 2", total: 490 });
    expect(days[1]?.byCategory.ADULT).toMatchObject({ total: 250, messageNumber: "Msg 1" });
    expect(days[1]?.byCategory.CAMPUS).toMatchObject({ total: 55, messageNumber: "Msg 6" });
    expect(days[1]?.byCategory.CHILDREN).toMatchObject({ total: 75 });
  });

  it("computes min and max daily headcount independently for each category", () => {
    const entries = [
      { ...base, id: "1", category: "ADULT", date: "2026-12-24", messageNumber: "Msg 1", maleCount: 50, femaleCount: 50 },
      { ...base, id: "2", category: "ADULT", date: "2026-12-25", messageNumber: "Msg 1", maleCount: 80, femaleCount: 70 },
      { ...base, id: "3", category: "ADULT", date: "2026-12-25", messageNumber: "Msg 2", maleCount: 10, femaleCount: 10 },
      { ...base, id: "4", category: "YOUTH", date: "2026-12-25", messageNumber: "Msg 1", maleCount: 20, femaleCount: 20 },
    ] as const;
    const ranges = computeHeadcountRanges(entries.map((e) => ({ ...e })));
    expect(ranges.ADULT).toMatchObject({ min: 100, max: 150, days: 2, minDate: "2026-12-24", maxDate: "2026-12-25" });
    expect(ranges.YOUTH).toMatchObject({ min: 40, max: 40, days: 1 });
    expect(ranges.CHILDREN).toBeNull();
    expect(ranges.CAMPUS).toBeNull();
  });

  it("uses each category's highest message per day for ranges so category maxes sum to the highest daily headcount", () => {
    const entries = [
      { ...base, id: "a1", category: "ADULT", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", maleCount: 90, femaleCount: 60 },
      { ...base, id: "a2", category: "ADULT", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 2", maleCount: 10, femaleCount: 10 },
      { ...base, id: "y1", category: "YOUTH", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", maleCount: 30, femaleCount: 20 },
      { ...base, id: "c1", category: "CAMPUS", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", maleCount: 12, femaleCount: 8 },
      { ...base, id: "ch1", category: "CHILDREN", date: "2026-12-25", dayLabel: "Day 2", messageNumber: "Msg 1", maleCount: 25, femaleCount: 25 },
    ];
    const ranges = computeHeadcountRanges(entries);
    expect(ranges.ADULT).toMatchObject({ min: 150, max: 150 });
    expect(ranges.YOUTH).toMatchObject({ min: 50, max: 50 });
    expect(ranges.CHILDREN).toMatchObject({ min: 50, max: 50 });
    expect(ranges.CAMPUS).toMatchObject({ min: 20, max: 20 });
    const categoryMaxTotal = REPORT_CATEGORIES.reduce((sum, key) => sum + (ranges[key]?.max ?? 0), 0);
    const dailyHighest = computeDailyHighestHeadcount(entries)[0]?.total;
    expect(categoryMaxTotal).toBe(dailyHighest);
  });
});

describe("daily matrix datasets", () => {
  it("builds daily verification counts by category and gender", () => {
    const result = computeDailyCategoryVerification([
      { category: "Adult", gender: "MALE", verifiedAt: "2026-12-24T09:00:00.000Z" },
      { category: "Adult", gender: "FEMALE", verifiedAt: "2026-12-24T10:00:00.000Z" },
      { category: "Youth", gender: "FEMALE", verifiedAt: "2026-12-24T11:00:00.000Z" },
      { category: "Campus", gender: "MALE", verifiedAt: "2026-12-25T09:00:00.000Z" },
    ]);
    expect(result.days.map((d) => d.date)).toEqual(["2026-12-24", "2026-12-25"]);
    expect(result.days[0]?.byCategory.ADULT).toEqual({ total: 2, male: 1, female: 1, other: 0 });
    expect(result.days[0]?.byCategory.YOUTH).toEqual({ total: 1, male: 0, female: 1, other: 0 });
    expect(result.days[1]?.byCategory.CAMPUS).toEqual({ total: 1, male: 1, female: 0, other: 0 });
    expect(result.byCategory.ADULT).toEqual({ total: 2, male: 1, female: 1, other: 0 });
    expect(result.totals).toEqual({ total: 4, male: 2, female: 2, other: 0 });
    expect(result.maxCell).toBe(2);
  });

  it("builds daily headcount gender totals from each category's highest message", () => {
    const base = { session: "S", message: "M", dayLabel: "Day 1", updatedAt: "2026-12-25T10:00:00.000Z" };
    const rows = computeDailyHeadcountGender([
      { ...base, id: "a1", category: "ADULT", date: "2026-12-25", messageNumber: "Msg 1", maleCount: 80, femaleCount: 70 },
      { ...base, id: "a2", category: "ADULT", date: "2026-12-25", messageNumber: "Msg 2", maleCount: 10, femaleCount: 10 },
      { ...base, id: "y1", category: "YOUTH", date: "2026-12-25", messageNumber: "Msg 1", maleCount: 20, femaleCount: 20 },
      { ...base, id: "c1", category: "CAMPUS", date: "2026-12-25", messageNumber: "Msg 1", maleCount: 12, femaleCount: 8 },
    ]);
    expect(rows[0]).toMatchObject({ date: "2026-12-25", male: 112, female: 98, total: 210 });
    expect(rows[0]?.byCategory.ADULT).toEqual({ male: 80, female: 70, total: 150 });
  });
});

describe("daily non-member verification counts", () => {
  it("counts explicit non-member variants per verification day and keeps zero days", () => {
    const days = computeDailyNonMembers([
      { departmentUnit: "Non-Member", verifiedAt: "2026-12-24T09:00:00.000Z" },
      { departmentUnit: "Non - Member", verifiedAt: "2026-12-24T10:00:00.000Z" },
      { departmentUnit: "Member", verifiedAt: "2026-12-24T11:00:00.000Z" },
      { departmentUnit: "Choristor", verifiedAt: "2026-12-25T09:00:00.000Z" },
      { departmentUnit: "non_member", verifiedAt: "2026-12-26T09:00:00.000Z" },
      { departmentUnit: "Non-Member", verifiedAt: null },
    ]);
    expect(days).toEqual([
      { date: "2026-12-24", total: 2 },
      { date: "2026-12-25", total: 0 },
      { date: "2026-12-26", total: 1 },
    ]);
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

describe("daily non-member breakdown", () => {
  it("splits daily non-member verified counts by gender and category", () => {
    const breakdown = computeDailyNonMembersBreakdown([
      { departmentUnit: "Non-Member", category: "Adult", gender: "MALE", verifiedAt: "2026-12-24T09:00:00.000Z" },
      { departmentUnit: "Non - Member", category: "Adult", gender: "FEMALE", verifiedAt: "2026-12-24T10:00:00.000Z" },
      { departmentUnit: "Member", category: "Youth", gender: "MALE", verifiedAt: "2026-12-25T09:00:00.000Z" },
      { departmentUnit: "Non-Member", category: "Youth", gender: "FEMALE", verifiedAt: "2026-12-25T11:00:00.000Z" },
    ]);
    expect(breakdown.days.map((d) => d.date)).toEqual(["2026-12-24", "2026-12-25"]);
    expect(breakdown.days[0]).toMatchObject({ total: 2, male: 1, female: 1 });
    expect(breakdown.days[0]?.byCategory.ADULT).toEqual({ total: 2, male: 1, female: 1, other: 0 });
    expect(breakdown.days[1]).toMatchObject({ total: 1, male: 0, female: 1 });
    expect(breakdown.totals).toEqual({ total: 3, male: 1, female: 2, other: 0 });
    expect(breakdown.byCategory.YOUTH).toEqual({ total: 1, male: 0, female: 1, other: 0 });
    expect(breakdown.peakDay).toBe("2026-12-24");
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
