import type { HeadcountCategory } from "./headcount-data";
import { percentage } from "./analytics/percentage";
import { isNonMemberRole } from "./membership";

export const REPORT_CATEGORIES: HeadcountCategory[] = ["ADULT", "YOUTH", "CHILDREN", "CAMPUS"];

export type ReportVerifiedRow = { gender: string | null; category: string | null };
export type CategoryTotals = { total: number; male: number; female: number };
export type VerifiedSummary = CategoryTotals & { byCategory: Record<HeadcountCategory, CategoryTotals> };

export function normalizeReportCategory(value: string | null | undefined): HeadcountCategory | null {
  const normalized = (value ?? "").trim().toLowerCase();
  if (normalized === "adult" || normalized === "adults") return "ADULT";
  if (normalized === "youth" || normalized === "youths") return "YOUTH";
  if (normalized === "children" || normalized === "child") return "CHILDREN";
  if (normalized === "campus") return "CAMPUS";
  return null;
}

function emptyCategoryTotals(): Record<HeadcountCategory, CategoryTotals> {
  return {
    ADULT: { total: 0, male: 0, female: 0 },
    YOUTH: { total: 0, male: 0, female: 0 },
    CHILDREN: { total: 0, male: 0, female: 0 },
    CAMPUS: { total: 0, male: 0, female: 0 },
  };
}

function addGender(target: CategoryTotals, gender: string | null | undefined): void {
  target.total += 1;
  const normalized = (gender ?? "").trim().toUpperCase();
  if (normalized === "MALE") target.male += 1;
  else if (normalized === "FEMALE") target.female += 1;
}

export function computeVerifiedSummary(rows: ReportVerifiedRow[]): VerifiedSummary {
  const summary: VerifiedSummary = { total: 0, male: 0, female: 0, byCategory: emptyCategoryTotals() };
  for (const row of rows) {
    addGender(summary, row.gender);
    const category = normalizeReportCategory(row.category);
    if (category) addGender(summary.byCategory[category], row.gender);
  }
  return summary;
}

export function dateKey(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export type DayVerification = { date: string; total: number; male: number; female: number };

export function computeDayVerification(rows: { gender: string | null; verifiedAt: Date | string | null }[], date: string): DayVerification {
  const result: DayVerification = { date, total: 0, male: 0, female: 0 };
  for (const row of rows) {
    if (dateKey(row.verifiedAt) !== date) continue;
    addGender(result, row.gender);
  }
  return result;
}

export type DailyNonMemberCount = { date: string; total: number };

/** Daily verified non-member counts using the shared explicit Non-Member role rule. */
export function computeDailyNonMembers(rows: { departmentUnit?: string | null; verifiedAt: Date | string | null }[]): DailyNonMemberCount[] {
  const byDate = new Map<string, number>();
  for (const row of rows) {
    const day = dateKey(row.verifiedAt);
    if (!day) continue;
    byDate.set(day, (byDate.get(day) ?? 0) + (isNonMemberRole(row.departmentUnit) ? 1 : 0));
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, total]) => ({ date, total }));
}

export type DailyNonMemberBreakdownRow = GroupCategoryCell & { date: string; byCategory: Record<HeadcountCategory, GroupCategoryCell> };
export type DailyNonMemberBreakdown = {
  days: DailyNonMemberBreakdownRow[];
  totals: GroupCategoryCell;
  byCategory: Record<HeadcountCategory, GroupCategoryCell>;
  peakDay: string | null;
};

/** Daily verified non-member breakdown by gender and category. */
export function computeDailyNonMembersBreakdown(rows: { departmentUnit?: string | null; category?: string | null; gender?: string | null; verifiedAt: Date | string | null }[]): DailyNonMemberBreakdown {
  const byDate = new Map<string, { total: GroupCategoryCell; byCategory: Record<HeadcountCategory, GroupCategoryCell> }>();
  const totals = emptyGroupCategoryCell();
  const byCategory: Record<HeadcountCategory, GroupCategoryCell> = {
    ADULT: emptyGroupCategoryCell(), YOUTH: emptyGroupCategoryCell(), CHILDREN: emptyGroupCategoryCell(), CAMPUS: emptyGroupCategoryCell(),
  };

  for (const row of rows) {
    const day = dateKey(row.verifiedAt);
    if (!day) continue;
    let entry = byDate.get(day);
    if (!entry) {
      entry = { total: emptyGroupCategoryCell(), byCategory: {
        ADULT: emptyGroupCategoryCell(), YOUTH: emptyGroupCategoryCell(), CHILDREN: emptyGroupCategoryCell(), CAMPUS: emptyGroupCategoryCell(),
      } };
      byDate.set(day, entry);
    }
    if (!isNonMemberRole(row.departmentUnit)) continue;
    addGroupCategoryCell(entry.total, row.gender);
    addGroupCategoryCell(totals, row.gender);
    const category = normalizeReportCategory(row.category);
    if (category) {
      addGroupCategoryCell(entry.byCategory[category], row.gender);
      addGroupCategoryCell(byCategory[category], row.gender);
    }
  }

  const days: DailyNonMemberBreakdownRow[] = [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, entry]) => ({ date, ...entry.total, byCategory: entry.byCategory }));
  const peak = days.reduce<DailyNonMemberBreakdownRow | null>((best, day) => (!best || day.total > best.total ? day : best), null);
  return { days, totals, byCategory, peakDay: peak && peak.total > 0 ? peak.date : null };
}

export type HeatmapCell = { total: number; male: number; female: number; other: number };
export type VerificationHeatmapRow = { name: string; total: number; male: number; female: number; cells: Record<string, HeatmapCell> };
export type VerificationHeatmap = { days: string[]; dayTotals: Record<string, HeatmapCell>; totals: HeatmapCell; groups: VerificationHeatmapRow[]; maxCell: number };

function emptyHeatCell(): HeatmapCell { return { total: 0, male: 0, female: 0, other: 0 }; }

function addHeatCell(target: HeatmapCell, gender?: string | null): void {
  target.total += 1;
  const normalized = (gender ?? "").trim().toUpperCase();
  if (normalized === "MALE") target.male += 1;
  else if (normalized === "FEMALE") target.female += 1;
  else target.other += 1;
}

export function buildVerificationHeatmap(rows: { group: string | null; verifiedAt: Date | string | null; gender?: string | null }[]): VerificationHeatmap {
  const daysSet = new Set<string>();
  const map = new Map<string, { name: string; cells: Record<string, HeatmapCell> }>();
  for (const row of rows) {
    const day = dateKey(row.verifiedAt);
    if (!day) continue;
    daysSet.add(day);
    const rawName = (row.group ?? "").trim() || "Not specified";
    const key = rawName.toLowerCase().replace(/\s+/g, " ");
    let entry = map.get(key);
    if (!entry) { entry = { name: rawName, cells: {} }; map.set(key, entry); }
    const cell = entry.cells[day] ?? (entry.cells[day] = emptyHeatCell());
    addHeatCell(cell, row.gender);
  }
  const days = [...daysSet].sort();
  const dayTotals: Record<string, HeatmapCell> = Object.fromEntries(days.map((day) => [day, emptyHeatCell()]));
  const totals = emptyHeatCell();
  let maxCell = 0;
  const groups: VerificationHeatmapRow[] = [...map.values()].map((entry) => {
    const rowTotals = emptyHeatCell();
    for (const day of days) {
      const cell = entry.cells[day] ?? emptyHeatCell();
      entry.cells[day] = cell;
      rowTotals.total += cell.total;
      rowTotals.male += cell.male;
      rowTotals.female += cell.female;
      rowTotals.other += cell.other;
      const dayTotal = dayTotals[day]!;
      dayTotal.total += cell.total;
      dayTotal.male += cell.male;
      dayTotal.female += cell.female;
      dayTotal.other += cell.other;
      totals.total += cell.total;
      totals.male += cell.male;
      totals.female += cell.female;
      totals.other += cell.other;
      if (cell.total > maxCell) maxCell = cell.total;
    }
    return { name: entry.name, total: rowTotals.total, male: rowTotals.male, female: rowTotals.female, cells: entry.cells };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  return { days, dayTotals, totals, groups, maxCell };
}

export type GroupCategoryCell = { total: number; male: number; female: number; other: number };
export type GroupCategoryRow = GroupCategoryCell & { name: string; byCategory: Record<HeadcountCategory, GroupCategoryCell> };
export type GroupCategoryBreakdown = {
  groups: GroupCategoryRow[];
  totals: GroupCategoryCell;
  byCategory: Record<HeadcountCategory, GroupCategoryCell>;
  uncategorized: number;
  maxCell: number;
};

function emptyGroupCategoryCell(): GroupCategoryCell { return { total: 0, male: 0, female: 0, other: 0 }; }
function addGroupCategoryCell(target: GroupCategoryCell, gender?: string | null): void {
  target.total += 1;
  const normalized = (gender ?? "").trim().toUpperCase();
  if (normalized === "MALE") target.male += 1;
  else if (normalized === "FEMALE") target.female += 1;
  else target.other += 1;
}

/** Verified gender breakdown by group and category for the executive matrix. */
export function buildGroupCategoryBreakdown(rows: { group?: string | null; category?: string | null; gender?: string | null }[]): GroupCategoryBreakdown {
  const map = new Map<string, { name: string; cells: Record<HeadcountCategory, GroupCategoryCell>; total: GroupCategoryCell }>();
  const totals = emptyGroupCategoryCell();
  const byCategory: Record<HeadcountCategory, GroupCategoryCell> = {
    ADULT: emptyGroupCategoryCell(), YOUTH: emptyGroupCategoryCell(), CHILDREN: emptyGroupCategoryCell(), CAMPUS: emptyGroupCategoryCell(),
  };
  let uncategorized = 0;
  let maxCell = 0;

  for (const row of rows) {
    const rawName = (row.group ?? "").trim() || "Not specified";
    const key = rawName.toLowerCase().replace(/\s+/g, " ");
    let entry = map.get(key);
    if (!entry) {
      entry = { name: rawName, total: emptyGroupCategoryCell(), cells: {
        ADULT: emptyGroupCategoryCell(), YOUTH: emptyGroupCategoryCell(), CHILDREN: emptyGroupCategoryCell(), CAMPUS: emptyGroupCategoryCell(),
      } };
      map.set(key, entry);
    }
    addGroupCategoryCell(entry.total, row.gender);
    addGroupCategoryCell(totals, row.gender);
    const category = normalizeReportCategory(row.category);
    if (category) {
      addGroupCategoryCell(entry.cells[category], row.gender);
      addGroupCategoryCell(byCategory[category], row.gender);
      maxCell = Math.max(maxCell, entry.cells[category].total);
    } else {
      uncategorized += 1;
    }
  }

  const groups: GroupCategoryRow[] = [...map.values()]
    .map((entry) => ({ name: entry.name, ...entry.total, byCategory: entry.cells }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  return { groups, totals, byCategory, uncategorized, maxCell };
}

export type DailyCategoryVerificationDay = GroupCategoryCell & { date: string; byCategory: Record<HeadcountCategory, GroupCategoryCell> };
export type DailyCategoryVerification = {
  days: DailyCategoryVerificationDay[];
  byCategory: Record<HeadcountCategory, GroupCategoryCell>;
  totals: GroupCategoryCell;
  maxCell: number;
};

/** Verified gender breakdown by day and category for the daily verification matrix. */
export function computeDailyCategoryVerification(rows: { category?: string | null; gender?: string | null; verifiedAt: Date | string | null }[]): DailyCategoryVerification {
  const byDate = new Map<string, { total: GroupCategoryCell; byCategory: Record<HeadcountCategory, GroupCategoryCell> }>();
  const byCategory: Record<HeadcountCategory, GroupCategoryCell> = {
    ADULT: emptyGroupCategoryCell(), YOUTH: emptyGroupCategoryCell(), CHILDREN: emptyGroupCategoryCell(), CAMPUS: emptyGroupCategoryCell(),
  };
  const totals = emptyGroupCategoryCell();
  let maxCell = 0;

  for (const row of rows) {
    const day = dateKey(row.verifiedAt);
    if (!day) continue;
    let entry = byDate.get(day);
    if (!entry) {
      entry = { total: emptyGroupCategoryCell(), byCategory: {
        ADULT: emptyGroupCategoryCell(), YOUTH: emptyGroupCategoryCell(), CHILDREN: emptyGroupCategoryCell(), CAMPUS: emptyGroupCategoryCell(),
      } };
      byDate.set(day, entry);
    }
    addGroupCategoryCell(entry.total, row.gender);
    addGroupCategoryCell(totals, row.gender);
    const category = normalizeReportCategory(row.category);
    if (category) {
      addGroupCategoryCell(entry.byCategory[category], row.gender);
      addGroupCategoryCell(byCategory[category], row.gender);
      maxCell = Math.max(maxCell, entry.byCategory[category].total);
    }
  }

  const days: DailyCategoryVerificationDay[] = [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, entry]) => ({ date, ...entry.total, byCategory: entry.byCategory }));
  return { days, byCategory, totals, maxCell };
}

export type DailyHeadcountGenderRow = {
  date: string;
  dayLabel: string;
  male: number;
  female: number;
  total: number;
  byCategory: Record<HeadcountCategory, { male: number; female: number; total: number }>;
};

/** Daily headcount gender totals built from each category's highest message per day. */
export function computeDailyHeadcountGender(entries: HeadcountEntryLike[]): DailyHeadcountGenderRow[] {
  return computeDailyHighestHeadcount(entries).map((day) => {
    let male = 0;
    let female = 0;
    const byCategory: DailyHeadcountGenderRow["byCategory"] = { ADULT: { male: 0, female: 0, total: 0 }, YOUTH: { male: 0, female: 0, total: 0 }, CHILDREN: { male: 0, female: 0, total: 0 }, CAMPUS: { male: 0, female: 0, total: 0 } };
    for (const category of REPORT_CATEGORIES) {
      const peak = day.byCategory[category];
      byCategory[category] = { male: peak.male, female: peak.female, total: peak.total };
      male += peak.male;
      female += peak.female;
    }
    return { date: day.date, dayLabel: day.dayLabel, male, female, total: day.total, byCategory };
  });
}

export type HeadcountEntryLike = {
  id?: string;
  category: HeadcountCategory | string;
  date: string;
  dayLabel: string;
  session: string;
  message: string;
  messageNumber: string;
  maleCount: number;
  femaleCount: number;
  altarCallMale?: number;
  altarCallFemale?: number;
  updatedAt?: Date | string | null;
};

export type SelectedHeadcountEntry = HeadcountEntryLike & { total: number };

function entryTotal(entry: HeadcountEntryLike): number {
  return (entry.maleCount ?? 0) + (entry.femaleCount ?? 0);
}

function updatedAtValue(entry: HeadcountEntryLike): number {
  if (!entry.updatedAt) return 0;
  const time = entry.updatedAt instanceof Date ? entry.updatedAt.getTime() : new Date(entry.updatedAt).getTime();
  return Number.isNaN(time) ? 0 : time;
}

/**
 * Repeated message numbers within the same category and day represent the same
 * message. Keep a single entry per key — the one with the highest recorded total
 * (latest updated on ties) — so daily totals never double-count.
 */
export function selectDailyHeadcountEntries(entries: HeadcountEntryLike[]): SelectedHeadcountEntry[] {
  const selected = new Map<string, SelectedHeadcountEntry>();
  for (const entry of entries) {
    const category = String(entry.category).toUpperCase();
    const messageNumber = String(entry.messageNumber).trim().toLowerCase();
    const key = `${category}|${entry.date}|${messageNumber}`;
    const candidate: SelectedHeadcountEntry = { ...entry, category, total: entryTotal(entry) };
    const current = selected.get(key);
    if (!current || candidate.total > current.total || (candidate.total === current.total && updatedAtValue(candidate) > updatedAtValue(current))) {
      selected.set(key, candidate);
    }
  }
  return [...selected.values()];
}

export type HeadcountDay = {
  date: string;
  total: number;
  male: number;
  female: number;
  byCategory: Record<HeadcountCategory, AltarCallCategoryTotals>;
};

/**
 * Headcount for a selected day uses the same rule as the daily highest-headcount
 * chart: keep each category's highest message for that day, then sum categories.
 * This keeps the report metric card and the chart bar identical.
 */
export function computeDayHeadcount(entries: HeadcountEntryLike[], date: string): HeadcountDay {
  const byCategory: Record<HeadcountCategory, AltarCallCategoryTotals> = {
    ADULT: { male: 0, female: 0, total: 0 },
    YOUTH: { male: 0, female: 0, total: 0 },
    CHILDREN: { male: 0, female: 0, total: 0 },
    CAMPUS: { male: 0, female: 0, total: 0 },
  };
  const day = computeDailyHighestHeadcount(entries).find((row) => row.date === date);
  if (!day) return { date, total: 0, male: 0, female: 0, byCategory };
  let male = 0;
  let female = 0;
  for (const category of REPORT_CATEGORIES) {
    const peak = day.byCategory[category];
    byCategory[category] = { male: peak.male, female: peak.female, total: peak.total };
    male += peak.male;
    female += peak.female;
  }
  return { date, total: day.total, male, female, byCategory };
}

export type DailyCategoryPeak = { total: number; male: number; female: number; messageNumber: string; session: string };
export type DailyHighestHeadcount = { date: string; dayLabel: string; total: number; byCategory: Record<HeadcountCategory, DailyCategoryPeak> };

function emptyCategoryPeak(): DailyCategoryPeak {
  return { total: 0, male: 0, female: 0, messageNumber: "", session: "" };
}

/**
 * For each day and category, select the single message with the highest
 * headcount, then sum those per-category highs into one daily total.
 */
export function computeDailyHighestHeadcount(entries: HeadcountEntryLike[]): DailyHighestHeadcount[] {
  const byDate = new Map<string, { dayLabel: string; byCategory: Record<HeadcountCategory, DailyCategoryPeak> }>();
  for (const entry of selectDailyHeadcountEntries(entries)) {
    const category = normalizeReportCategory(String(entry.category));
    if (!category) continue;
    let bucket = byDate.get(entry.date);
    if (!bucket) {
      bucket = { dayLabel: entry.dayLabel, byCategory: { ADULT: emptyCategoryPeak(), YOUTH: emptyCategoryPeak(), CHILDREN: emptyCategoryPeak(), CAMPUS: emptyCategoryPeak() } };
      byDate.set(entry.date, bucket);
    }
    const male = entry.maleCount ?? 0;
    const female = entry.femaleCount ?? 0;
    const total = male + female;
    const current = bucket.byCategory[category];
    if (total > current.total) {
      bucket.byCategory[category] = { total, male, female, messageNumber: String(entry.messageNumber ?? ""), session: String(entry.session ?? "") };
    }
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, bucket]) => ({
      date,
      dayLabel: bucket.dayLabel,
      total: REPORT_CATEGORIES.reduce((sum, key) => sum + bucket.byCategory[key].total, 0),
      byCategory: bucket.byCategory,
    }));
}

export type HeadcountRange = { min: number; max: number; days: number; minDate: string; maxDate: string } | null;
export type HeadcountRanges = Record<HeadcountCategory, HeadcountRange>;

export function computeHeadcountRanges(entries: HeadcountEntryLike[]): HeadcountRanges {
  const daily = new Map<string, number>();
  for (const entry of selectDailyHeadcountEntries(entries)) {
    const key = `${String(entry.category).toUpperCase()}|${entry.date}`;
    const current = daily.get(key);
    if (current === undefined || entry.total > current) daily.set(key, entry.total);
  }
  const byCategory = new Map<string, { date: string; total: number }[]>();
  for (const [key, total] of daily.entries()) {
    const [category, date] = key.split("|");
    if (!category || !date) continue;
    const list = byCategory.get(category) ?? [];
    list.push({ date, total });
    byCategory.set(category, list);
  }
  const ranges: HeadcountRanges = { ADULT: null, YOUTH: null, CHILDREN: null, CAMPUS: null };
  for (const category of REPORT_CATEGORIES) {
    const list = (byCategory.get(category) ?? []).sort((a, b) => a.date.localeCompare(b.date));
    if (!list.length) continue;
    let min = list[0]!;
    let max = list[0]!;
    for (const item of list) {
      if (item.total < min.total) min = item;
      if (item.total > max.total) max = item;
    }
    ranges[category] = { min: min.total, max: max.total, days: list.length, minDate: min.date, maxDate: max.date };
  }
  return ranges;
}

export type BaptismCategoryTotals = { male: number; female: number; total: number };
export type BaptismBreakdown = BaptismCategoryTotals & { byCategory: Record<HeadcountCategory, BaptismCategoryTotals> };

export function computeBaptismBreakdown(entries: { category: string; maleCount: number; femaleCount: number }[]): BaptismBreakdown {
  const byCategory: Record<HeadcountCategory, BaptismCategoryTotals> = {
    ADULT: { male: 0, female: 0, total: 0 },
    YOUTH: { male: 0, female: 0, total: 0 },
    CHILDREN: { male: 0, female: 0, total: 0 },
    CAMPUS: { male: 0, female: 0, total: 0 },
  };
  const result: BaptismCategoryTotals = { male: 0, female: 0, total: 0 };
  for (const entry of entries) {
    const category = normalizeReportCategory(entry.category);
    if (!category) continue;
    const male = Math.max(0, entry.maleCount ?? 0);
    const female = Math.max(0, entry.femaleCount ?? 0);
    byCategory[category].male += male;
    byCategory[category].female += female;
    byCategory[category].total += male + female;
    result.male += male;
    result.female += female;
    result.total += male + female;
  }
  return { ...result, byCategory };
}

export type MembershipBreakdown = { members: number; nonMembers: number; total: number };

/** Every department/role counts as a Member except an explicit Non-Member entry. */
export function computeMembershipBreakdown(rows: { departmentUnit: string | null }[]): MembershipBreakdown {
  let nonMembers = 0;
  for (const row of rows) {
    if (isNonMemberRole(row.departmentUnit)) nonMembers += 1;
  }
  return { members: rows.length - nonMembers, nonMembers, total: rows.length };
}

export type AltarCallCategoryTotals = { male: number; female: number; total: number };
export type AltarCallDay = { date: string; male: number; female: number; total: number };
export type AltarCallBreakdown = AltarCallCategoryTotals & { byCategory: Record<HeadcountCategory, AltarCallCategoryTotals>; byDay: AltarCallDay[] };

function computeMessageResponseBreakdown(entries: HeadcountEntryLike[], maleOf: (entry: HeadcountEntryLike) => number, femaleOf: (entry: HeadcountEntryLike) => number): AltarCallBreakdown {
  const byCategory: Record<HeadcountCategory, AltarCallCategoryTotals> = {
    ADULT: { male: 0, female: 0, total: 0 },
    YOUTH: { male: 0, female: 0, total: 0 },
    CHILDREN: { male: 0, female: 0, total: 0 },
    CAMPUS: { male: 0, female: 0, total: 0 },
  };
  const total: AltarCallCategoryTotals = { male: 0, female: 0, total: 0 };
  const byDay = new Map<string, AltarCallDay>();
  for (const entry of selectDailyHeadcountEntries(entries)) {
    const male = maleOf(entry);
    const female = femaleOf(entry);
    const category = normalizeReportCategory(String(entry.category));
    total.male += male;
    total.female += female;
    total.total += male + female;
    if (category) {
      const bucket = byCategory[category];
      bucket.male += male;
      bucket.female += female;
      bucket.total += male + female;
    }
    const day = byDay.get(entry.date) ?? { date: entry.date, male: 0, female: 0, total: 0 };
    day.male += male;
    day.female += female;
    day.total += male + female;
    byDay.set(entry.date, day);
  }
  return { ...total, byCategory, byDay: [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)) };
}

export function computeAltarCallBreakdown(entries: HeadcountEntryLike[]): AltarCallBreakdown {
  return computeMessageResponseBreakdown(entries, (entry) => entry.altarCallMale ?? 0, (entry) => entry.altarCallFemale ?? 0);
}

export type AgeGroupStat = { name: string; count: number; percent: number };

export function computeAgeGroupBreakdown(rows: { ageGroup: string | null }[]): AgeGroupStat[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const name = (row.ageGroup ?? "").trim() || "Not specified";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const total = rows.length;
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count, percent: percentage(count, total) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
