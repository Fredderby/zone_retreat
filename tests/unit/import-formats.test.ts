import { readFileSync } from "node:fs";
import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { parseWorkbook } from "../../lib/import/parse";

const WORKBOOK = "C:\\Users\\fredk\\Downloads\\December_2026_Retreat_Registrations.xlsx";

describe("supported workbook formats", () => {
  it.each(["xlsx", "xls", "csv"] as const)("parses supplied workbook converted to .%s", (format) => {
    const source = XLSX.read(readFileSync(WORKBOOK), { type: "buffer" }); const sheetName = source.Sheets["Retreat Registrations"] ? "Retreat Registrations" : source.SheetNames[0];
    const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, source.Sheets[sheetName], "Retreat Registrations");
    const bytes = XLSX.write(workbook, { type: "buffer", bookType: format }); const parsed = parseWorkbook(bytes, `registration.${format}`);
    expect(parsed.rows).toHaveLength(25); expect(parsed.rows[0].values.fullName?.trim()).toBeTruthy(); expect(parsed.headers).toHaveLength(25);
  });
});
