import { describe, expect, it } from "vitest";
import { findActiveNavigation, initials, navGroups, navItems, visibleNavigationGroups } from "../../components/layout/navigation";

describe("grouped navigation", () => {
  it("keeps the approved five groups and adds import/review/audit destinations", () => {
    expect(navGroups.map((group) => group.name)).toEqual(["Overview", "Registrations", "Insights", "Welfare", "Administration"]);
    expect(navItems.map((item) => item.href)).toEqual(expect.arrayContaining(["/dashboard", "/registrations", "/import", "/import/review", "/analytics", "/verification", "/special-diet", "/backups", "/users", "/audit", "/settings"]));
  });

  it("filters by permission and removes empty groups", () => {
    const viewer = visibleNavigationGroups(["dashboard:read", "analytics:read"]);
    expect(viewer.map((group) => group.name)).toEqual(["Overview", "Insights"]);
    expect(viewer.flatMap((group) => group.items).map((item) => item.href)).toEqual(["/dashboard", "/analytics"]);
    const catering = visibleNavigationGroups(["dashboard:read", "diet:read"]);
    expect(catering.map((group) => group.name)).toEqual(["Overview", "Welfare"]);
    expect(visibleNavigationGroups([])).toEqual([]);
  });

  it("selects the longest matching child route, never two active items", () => {
    expect(findActiveNavigation("/import/review", navGroups)?.item.name).toBe("Duplicate review");
    expect(findActiveNavigation("/import", navGroups)?.item.name).toBe("Import registrations");
    expect(findActiveNavigation("/registrations/abc", navGroups)?.item.name).toBe("All registrations");
    expect(findActiveNavigation("/audit", navGroups)?.group.name).toBe("Administration");
    expect(findActiveNavigation("/missing", navGroups)).toBeNull();
  });

  it("builds safe initials", () => { expect(initials("Retreat Data Officer")).toBe("RD"); expect(initials("  ")).toBe("DR"); });
});
