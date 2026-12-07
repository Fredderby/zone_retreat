import { describe, expect, it } from "vitest";
import { addInserted, classifyRow, emptyDuplicateIndex, type NormalizedRow } from "../../lib/import/detect";
import { FIELD_KEYS } from "../../lib/normalize";

function row(name: string, phone: string | null, id = name): NormalizedRow {
  return {
    sourceRowIndex: 1,
    raw: Object.fromEntries(FIELD_KEYS.map((k) => [k, ""])) as Record<(typeof FIELD_KEYS)[number], string>,
    fullNameRaw: name,
    normalizedName: name.trim().toLowerCase().replace(/\s+/g, " "),
    contactRaw: phone ?? "",
    normalizedPhone: phone,
    ...{ id },
  };
}

describe("classifyRow", () => {
  it("flags five family members sharing one contact without dropping or phone-only dedup", () => {
    const index = emptyDuplicateIndex();
    const phone = "0549175181";
    const names = ["Adriana Koduah Gaewu", "Maxwell Eyram Aseda Gaewu", "Einstein Wolanyo Adom Gaewu", "Lois Akorfa Antwiwaa Gaewu", "Mary Amevor"];
    const results = names.map((name, i) => {
      const candidate = row(name, phone);
      const classification = classifyRow(candidate, index);
      if (classification.outcome === "INSERT") addInserted(index, candidate.normalizedName, phone, `id-${i}`);
      return classification;
    });
    expect(results[0].outcome).toBe("INSERT");
    expect(results.slice(1)).toEqual([
      { outcome: "HOLD", reviewType: "SAME_CONTACT_DIFF_NAME", existingRegistrationId: "id-0" },
      { outcome: "HOLD", reviewType: "SAME_CONTACT_DIFF_NAME", existingRegistrationId: "id-0" },
      { outcome: "HOLD", reviewType: "SAME_CONTACT_DIFF_NAME", existingRegistrationId: "id-0" },
      { outcome: "HOLD", reviewType: "SAME_CONTACT_DIFF_NAME", existingRegistrationId: "id-0" },
    ]);
  });

  it("detects exact duplicates by normalised name + contact", () => {
    const index = emptyDuplicateIndex();
    addInserted(index, "miracle adu adjei", "0549514333", "reg-1");
    expect(classifyRow(row("Miracle  Adu Adjei", "0549514333"), index)).toEqual({ outcome: "EXACT_DUPLICATE", existingRegistrationId: "reg-1" });
  });

  it("flags same name, different contact", () => {
    const index = emptyDuplicateIndex();
    addInserted(index, "miracle adu adjei", "0549514333", "reg-1");
    expect(classifyRow(row("MIRACLE ADU ADJEI", "0244019196"), index)).toEqual({ outcome: "HOLD", reviewType: "SAME_NAME_DIFF_CONTACT", existingRegistrationId: "reg-1" });
  });

  it("flags missing contact for review rather than discarding", () => {
    const index = emptyDuplicateIndex();
    expect(classifyRow(row("Mary Amevor", null), index)).toEqual({ outcome: "HOLD", reviewType: "MISSING_CONTACT", existingRegistrationId: undefined });
  });
});
