import { describe, expect, it } from "vitest";
import { InvalidWorkbookError, parseWorkbook } from "../../lib/import/parse";
import { restorePublicMessage, restoreReasonCode, safeLogError } from "../../lib/safe-error";

const sentinel = ["SECRET", "password=topsecret", "mysql://user:pass@host/db", "C:\\server\\secret\\file", "SELECT * FROM User", "person@example.com", "DROP TABLE User"].join(" ");

describe("safe diagnostic output", () => {
  it("never copies raw internals into logs + public restore output", () => { const error = new Error(`${sentinel} checksum SHA-256 UNKNOWN table`); const serialized = JSON.stringify({ log: safeLogError(error), public: restorePublicMessage(error), code: restoreReasonCode(error) }); expect(serialized).not.toContain("SECRET"); expect(serialized).not.toContain("topsecret"); expect(serialized).not.toContain("mysql://"); expect(serialized).not.toContain("C:\\"); expect(serialized).not.toContain("SELECT *"); expect(serialized).not.toContain("person@example.com"); expect(serialized).not.toContain("DROP TABLE"); expect(serialized).not.toContain(sentinel); });
  it("malformed workbook does not expose raw SheetJS diagnostic sentinel", () => { const input = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from(sentinel)]); let caught: unknown; try { parseWorkbook(input, "bad.xlsx"); } catch (error) { caught = error; } expect(caught).toBeInstanceOf(InvalidWorkbookError); expect((caught as InvalidWorkbookError).code).toBe("PARSE_ERROR"); expect((caught as InvalidWorkbookError).message).not.toContain("SECRET"); expect((caught as InvalidWorkbookError).message).not.toContain(sentinel); });
});
