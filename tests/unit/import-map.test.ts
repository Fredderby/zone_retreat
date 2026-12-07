import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIELD_KEYS } from "../../lib/normalize";
import { buildRegistration } from "../../lib/import/commit";
import { InvalidWorkbookError, parseWorkbook } from "../../lib/import/parse";
import { validateRows } from "../../lib/import/validate";

const WORKBOOK = new URL("../fixtures/new-form-responses.csv", import.meta.url);

describe("parseWorkbook", () => {
  it("maps all 25 columns of the current form layout", () => {
    const buffer = readFileSync(WORKBOOK);
    const parsed = parseWorkbook(buffer, "new-form-responses.csv");

    expect(parsed.totalRows).toBe(2);
    expect(parsed.headers).toHaveLength(25);
    expect(FIELD_KEYS.every((key) => parsed.rows.every((row) => key in row.values))).toBe(true);
    expect(FIELD_KEYS).toHaveLength(25);
    expect(FIELD_KEYS.filter((key) => !(key in parsed.rows[0].values))).toEqual([]);

    expect(parsed.rows[0].values.fullName).toBe("Ada Mensah");
    expect(parsed.rows[0].values.contactNumber).toBe("0200000001");
    expect(parsed.rows[0].values.regionGroup).toBe("Tema");
    expect(parsed.rows[0].values.departmentUnit).toBe("Member");
    expect(parsed.rows[0].values.churchStatus).toBe("Adult");
    expect(parsed.rows[0].values.ageGroup).toContain("–");
    expect(parsed.rows[1].values.fullName).toBe("Kofi Boateng");
    expect(parsed.rows[1].values.departmentUnit).toBe("Pastor");
    expect(parsed.fileHash).toMatch(/^[a-f0-9]{64}$/);

    const built = parsed.rows.map((row) => buildRegistration(row.values, row.index, "test-batch", "test-actor"));
    expect(built[0].churchStatus).toBe("OTHER");
    expect(built[1].churchStatus).toBe("PASTOR_MINISTER");
    expect(built[0].churchStatusRaw).toBe("Adult");
    expect(built[0].ageGroup).toBe("26-40 years");
  });

  it("rejects random bytes as BAD_FORMAT", () => {
    const noise = Buffer.from(Array.from({ length: 128 }, (_, i) => (i * 37 + 11) % 256));
    expect(() => parseWorkbook(noise, "noise.xlsx")).toThrowError(InvalidWorkbookError);
    try { parseWorkbook(noise, "noise.xlsx"); } catch (error) {
      expect((error as InvalidWorkbookError).code).toBe("BAD_FORMAT");
    }
  });

  it("rejects oversized files", () => {
    const big = Buffer.alloc(10 * 1024 * 1024 + 1);
    expect(() => parseWorkbook(big, "big.xlsx")).toThrowError(InvalidWorkbookError);
  });
});

describe("validateRows", () => {
  it("requires a full name and validates email only when present; missing contact is not an error", () => {
    const row = { index: 1, values: Object.fromEntries(FIELD_KEYS.map((k) => [k, ""])) as Record<(typeof FIELD_KEYS)[number], string> };
    const invalid = validateRows([{ ...row, values: { ...row.values, email: "not-an-email" } }])[0];
    expect(invalid.errors).toContain("Full name is required.");
    expect(invalid.errors).toContain("Email address is invalid.");
    expect(invalid.errors.some((e) => /contact/i.test(e))).toBe(false);

    const noContact = validateRows([{ ...row, values: { ...row.values, fullName: "Mary Amevor" } }])[0];
    expect(noContact.errors).toEqual([]);
  });
});
