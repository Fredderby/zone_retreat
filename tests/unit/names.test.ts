import { describe, expect, it } from "vitest";
import { toProperName } from "../../lib/names";
import { buildRegistration } from "../../lib/import/commit";
import { FIELD_KEYS, type FieldKey } from "../../lib/normalize";

const blank = Object.fromEntries(FIELD_KEYS.map((key) => [key, ""])) as Record<FieldKey, string>;

describe("toProperName", () => {
  it("converts all-caps, lowercase and messy spacing to proper name format", () => {
    expect(toProperName("AMA MENSAH")).toBe("Ama Mensah");
    expect(toProperName("ama mensah")).toBe("Ama Mensah");
    expect(toProperName("  ADRIANA   KODUAH GAEWU ")).toBe("Adriana Koduah Gaewu");
    expect(toProperName("Assurance akhabue ")).toBe("Assurance Akhabue");
    expect(toProperName("Comfort  Frimpong")).toBe("Comfort Frimpong");
  });

  it("handles hyphens, apostrophes, initials, titles and unicode letters", () => {
    expect(toProperName("JEAN-LUC PICARD")).toBe("Jean-Luc Picard");
    expect(toProperName("O'BRIEN")).toBe("O'Brien");
    expect(toProperName("K. A. MENSAH")).toBe("K. A. Mensah");
    expect(toProperName("Mr.James Esseku Tetteh ")).toBe("Mr. James Esseku Tetteh");
    expect(toProperName("Rebecca N-nankola ")).toBe("Rebecca N-Nankola");
    expect(toProperName("Jared-zion Djolegbehou ")).toBe("Jared-Zion Djolegbehou");
    expect(toProperName("MËZA SÉPHORA MANDELA")).toBe("Mëza Séphora Mandela");
    expect(toProperName("1ST")).toBe("1ST");
  });

  it("is idempotent on already-proper names", () => {
    for (const name of ["Mary Altar-Ed Danso", "Francis Abu-Bonsrah", "Deborah Osei-Kuffour", "Blekpe A. Lina"]) {
      expect(toProperName(name)).toBe(name);
    }
  });

  it("is applied automatically when building a registration", () => {
    const built = buildRegistration({ ...blank, fullName: "  KWABENA  WIAFE AKENTENG " }, 0, "", "actor");
    expect(built.fullNameRaw).toBe("Kwabena Wiafe Akenteng");
  });
});
