import type { HeadcountCategory } from "./headcount-data";
import { percentage } from "./analytics/percentage";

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

export type VerificationHeatmapRow = { name: string; total: number; cells: Record<string, number> };
export type VerificationHeatmap = { days: string[]; dayTotals: Record<string, number>; groups: VerificationHeatmapRow[]; maxCell: number };

export function buildVerificationHeatmap(rows: { group: string | null; verifiedAt: Date | string | null }[]): VerificationHeatmap {
  const daysSet = new Set<string>();
  const map = new Map<string, { name: string; total: number; cells: Record<string, number> }>();
  for (const row of rows) {
    const day = dateKey(row.verifiedAt);
    if (!day) continue;
    daysSet.add(day);
    const rawName = (row.group ?? "").trim() || "Not specified";
    const key = rawName.toLowerCase().replace(/\s+/g, " ");
    let entry = map.get(key);
    if (!entry) { entry = { name: rawName, total: 0, cells: {} }; map.set(key, entry); }
    entry.total += 1;
    entry.cells[day] = (entry.cells[day] ?? 0) + 1;
  }
  const days = [...daysSet].sort();
  const dayTotals: Record<string, number> = Object.fromEntries(days.map((day) => [day, 0]));
  let maxCell = 0;
  for (const entry of map.values()) {
    for (const day of days) {
      const count = entry.cells[day] ?? 0;
      entry.cells[day] = count;
      dayTotals[day] += count;
      if (count > maxCell) maxCell = count;
    }
  }
  const groups = [...map.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  return { days, dayTotals, groups, maxCell };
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

export type HeadcountRange = { min: number; max: number; days: number; minDate: string; maxDate: string } | null;
export type HeadcountRanges = Record<HeadcountCategory, HeadcountRange>;

export function computeHeadcountRanges(entries: HeadcountEntryLike[]): HeadcountRanges {
  const daily = new Map<string, number>();
  for (const entry of selectDailyHeadcountEntries(entries)) {
    const key = `${String(entry.category).toUpperCase()}|${entry.date}`;
    daily.set(key, (daily.get(key) ?? 0) + entry.total);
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

export type MembershipBreakdown = { members: number; nonMembers: number; total: number };

/** Every department/role counts as a Member except an explicit Non-Member entry. */
export function computeMembershipBreakdown(rows: { departmentUnit: string | null }[]): MembershipBreakdown {
  let nonMembers = 0;
  for (const row of rows) {
    const normalized = (row.departmentUnit ?? "").trim().toLowerCase().replace(/[\s_-]+/g, " ");
    if (normalized === "non member") nonMembers += 1;
  }
  return { members: rows.length - nonMembers, nonMembers, total: rows.length };
}

export type AltarCallCategoryTotals = { male: number; female: number; total: number };
export type AltarCallDay = { date: string; male: number; female: number; total: number };
export type AltarCallBreakdown = AltarCallCategoryTotals & { byCategory: Record<HeadcountCategory, AltarCallCategoryTotals>; byDay: AltarCallDay[] };

export function computeAltarCallBreakdown(entries: HeadcountEntryLike[]): AltarCallBreakdown {
  const byCategory: Record<HeadcountCategory, AltarCallCategoryTotals> = {
    ADULT: { male: 0, female: 0, total: 0 },
    YOUTH: { male: 0, female: 0, total: 0 },
    CHILDREN: { male: 0, female: 0, total: 0 },
    CAMPUS: { male: 0, female: 0, total: 0 },
  };
  const total: AltarCallCategoryTotals = { male: 0, female: 0, total: 0 };
  const byDay = new Map<string, AltarCallDay>();
  for (const entry of selectDailyHeadcountEntries(entries)) {
    const male = entry.altarCallMale ?? 0;
    const female = entry.altarCallFemale ?? 0;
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
