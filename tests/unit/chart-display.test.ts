import { describe, expect, it } from "vitest";
import { compactTick, pieLegendItems, trendTick, visibleBars } from "../../lib/analytics/chart-display";

const rows = [
  { name: "Below 12 years", value: 40 },
  { name: "18-25 years", value: 12 },
  { name: "26-40 years", value: 30 },
  { name: "41-60 years", value: 55 },
  { name: "Above 60 years", value: 25 },
  { name: "12-17 years", value: 8 },
  { name: "Unspecified", value: 2 },
];

describe("chart display helpers", () => {
  it("limits compact bar charts to the top six categories while keeping desktop at twelve", () => {
    expect(visibleBars(rows, true).map((r) => r.name)).toEqual(["41-60 years", "Below 12 years", "26-40 years", "Above 60 years", "18-25 years", "12-17 years"]);
    expect(visibleBars(rows, false)).toHaveLength(7);
  });

  it("shortens long category ticks on compact charts", () => {
    expect(compactTick("Below 12 years", true)).toBe("Below 12 ye…");
    expect(compactTick("Below 12 years", false)).toBe("Below 12 years");
    expect(compactTick("Anyaa", true)).toBe("Anyaa");
  });

  it("formats compact trend dates as short month-day labels", () => {
    expect(trendTick("2026-12-06", true)).toBe("Dec 6");
    expect(trendTick("2026-12-06", false)).toBe("2026-12-06");
    expect(trendTick("not-a-date", true)).toBe("not-a-date");
  });

  it("builds pie legend labels with percentages", () => {
    expect(pieLegendItems([{ name: "Female", value: 92 }, { name: "Male", value: 84 }])).toEqual([
      { name: "Female", value: 92, percent: 52.3, label: "Female — 52.3%" },
      { name: "Male", value: 84, percent: 47.7, label: "Male — 47.7%" },
    ]);
    expect(pieLegendItems([])).toEqual([]);
  });
});
