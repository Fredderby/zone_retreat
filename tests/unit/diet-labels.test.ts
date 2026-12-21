import { describe, expect, it } from "vitest";
import { dietLabel } from "../../lib/diet-labels";

describe("diet status labels", () => {
  it("uses domain-specific wording for allergies, avoidances, accommodation and assistance", () => {
    expect(dietLabel("REPORTED", "allergies")).toBe("Food allergies reported");
    expect(dietLabel("NONE_REPORTED", "allergies")).toBe("No food allergies reported");
    expect(dietLabel("UNKNOWN", "allergies")).toBe("Response missing or unclear");
    expect(dietLabel("REPORTED", "avoidances")).toBe("Foods to avoid reported");
    expect(dietLabel("NONE_REPORTED", "avoidances")).toBe("No foods to avoid reported");
    expect(dietLabel("REPORTED", "accommodation")).toBe("Accommodation needs reported");
    expect(dietLabel("NONE_REPORTED", "accommodation")).toBe("No accommodation needs reported");
    expect(dietLabel("UNKNOWN", "accommodation")).toBe("Response missing or unclear");
    expect(dietLabel("REPORTED", "assistance")).toBe("Special assistance requested");
    expect(dietLabel("NONE_REPORTED", "assistance")).toBe("No special assistance requested");
  });
});
