import { readFileSync } from "node:fs";
import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { parseWorkbook } from "../../lib/import/parse";

const WORKBOOK = new URL("../fixtures/new-form-responses.csv", import.meta.url);

describe("supported workbook formats", () => {
  it.each(["xlsx", "xls", "csv"] as const)("parses the current form layout converted to .%s", (format) => {
    const source = XLSX.read(readFileSync(WORKBOOK).toString("utf8"), { type: "string" });
    const sheetName = source.SheetNames[0];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, source.Sheets[sheetName], "Retreat Registrations");
    const bytes = XLSX.write(workbook, { type: "buffer", bookType: format });
    const parsed = parseWorkbook(bytes, `registration.${format}`);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0].values.fullName?.trim()).toBe("Ada Mensah");
    expect(parsed.rows[0].values.departmentUnit).toBe("Member");
    expect(parsed.rows[0].values.churchStatus).toBe("Adult");
    expect(parsed.headers).toHaveLength(25);
  });
});
