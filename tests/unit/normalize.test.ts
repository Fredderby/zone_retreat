import { describe, expect, it } from "vitest";
import {
  classifyTristate,
  FIELD_KEYS,
  normalizeAgeGroup,
  normalizeHeader,
  normalizeName,
  normalizePhone,
  parseTimestamp,
} from "../../lib/normalize";

describe("name normalisation", () => {
  it("lowercases, NFKC-normalises and collapses whitespace", () => {
    expect(normalizeName("  MIRACLE   ADU ADJEI ")).toBe("miracle adu adjei");
    expect(normalizeName("Ruth   Ekua   Adjin-Tettey")).toBe("ruth ekua adjin tettey");
    expect(normalizeName(null)).toBe("");
  });
});

describe("Ghanaian phone normalisation", () => {
  it("handles +233, 233, 0-prefixed and punctuation formats consistently", () => {
    expect(normalizePhone("+233 549 175 181")).toBe("0549175181");
    expect(normalizePhone("233549175181")).toBe("0549175181");
    expect(normalizePhone("0549 175 181")).toBe("0549175181");
    expect(normalizePhone("0549-175-181")).toBe("0549175181");
    expect(normalizePhone("(024) 401-9196")).toBe("0244019196");
    expect(normalizePhone("0244019196")).toBe("0244019196");
  });
  it("returns null for missing numbers", () => {
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("   ")).toBeNull();
    expect(normalizePhone(null)).toBeNull();
  });
});

describe("header mapping", () => {
  it("strips numeric prefixes and maps all 25 workbook headers", () => {
    expect(normalizeHeader("1. Full Name")).toBe("fullName");
    expect(normalizeHeader("25. If yes please specify the special assistance required")).toBe("assistanceDetails");
    expect(normalizeHeader("Unexpected")).toBeNull();
  });

  it("knows exactly the 25 fields", () => {
    expect(FIELD_KEYS).toEqual([
      "timestamp", "email", "fullName", "gender", "ageGroup", "contactNumber", "whatsappNumber",
      "residentialArea", "localAssembly", "district", "regionGroup", "departmentUnit", "churchStatus",
      "intention", "attendanceMode", "partialAttendanceDays", "hasDependants", "dependantsCount",
      "allergies", "allergensSpecified", "avoidances", "accommodation", "accommodationDetails",
      "assistance", "assistanceDetails",
    ]);
  });
});

describe("misc", () => {
  it("normalises en-dash age ranges", () => {
    expect(normalizeAgeGroup("41–60 years")).toBe("41-60 years");
    expect(normalizeAgeGroup("26–40 years")).toBe("26-40 years");
  });

  it("parses Google-Forms timestamps", () => {
    const d = parseTimestamp("12/3/2026 20:50:26");
    expect(d).not.toBeNull();
    expect(d!.getFullYear()).toBe(2026);
    expect(d!.getMonth()).toBe(11);
    expect(d!.getDate()).toBe(3);
  });

  it("classifies tri-state answers without treating blank as No", () => {
    expect(classifyTristate("")).toBe("UNKNOWN");
    expect(classifyTristate(null)).toBe("UNKNOWN");
    expect(classifyTristate("No")).toBe("NONE_REPORTED");
    expect(classifyTristate("no")).toBe("NONE_REPORTED");
    expect(classifyTristate("N/A")).toBe("UNKNOWN");
    expect(classifyTristate("none given")).toBe("UNKNOWN");
    expect(classifyTristate("BANKU, GARI AND PORRIDGE")).toBe("REPORTED");
  });
});
