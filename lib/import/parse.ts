import { createHash } from "node:crypto";
import * as XLSX from "xlsx";
import { FIELD_KEYS, normalizeHeader, type FieldKey } from "../normalize";

export type RawRow = { index: number; values: Record<FieldKey, string> };
export type ParsedWorkbook = {
  sheetName: string;
  headers: string[];
  rows: RawRow[];
  totalRows: number;
  fileHash: string;
};

export class InvalidWorkbookError extends Error {
  constructor(
    public code:
      | "BAD_FORMAT"
      | "TOO_LARGE"
      | "MISSING_COLUMNS"
      | "EMPTY"
      | "PARSE_ERROR"
      | "UNSUPPORTED_TYPE",
    message: string,
  ) {
    super(message);
    this.name = "InvalidWorkbookError";
  }
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function emptyValues(): Record<FieldKey, string> {
  return Object.fromEntries(FIELD_KEYS.map((k) => [k, ""])) as Record<FieldKey, string>;
}

function hasMagic(buffer: Buffer, bytes: number[], length = bytes.length): boolean {
  return buffer.length >= length && bytes.every((b, i) => buffer[i] === b);
}

function checkFormat(buffer: Buffer, filename: string): "xlsx" | "xls" | "csv" {
  const ext = filename.toLowerCase().split(".").pop() ?? "";
  if (ext === "xlsx") {
    if (!hasMagic(buffer, [0x50, 0x4b, 0x03, 0x04])) throw new InvalidWorkbookError("BAD_FORMAT", "Not a valid .xlsx workbook");
    return "xlsx";
  }
  if (ext === "xls") {
    if (!hasMagic(buffer, [0xd0, 0xcf, 0x11, 0xe0], 4)) throw new InvalidWorkbookError("BAD_FORMAT", "Not a valid .xls workbook");
    return "xls";
  }
  if (ext === "csv") {
    try { new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { throw new InvalidWorkbookError("BAD_FORMAT", "CSV must be valid UTF-8 text"); }
    return "csv";
  }
  throw new InvalidWorkbookError("UNSUPPORTED_TYPE", "Supported file types are .xlsx, .xls and .csv");
}

export function parseWorkbook(file: Buffer, filename: string): ParsedWorkbook {
  if (file.length === 0) throw new InvalidWorkbookError("EMPTY", "The uploaded file is empty");
  if (file.length > MAX_FILE_BYTES) throw new InvalidWorkbookError("TOO_LARGE", "Maximum upload size is 10 MB");

  const format = checkFormat(file, filename);

  let workbook: XLSX.WorkBook;
  try {
    workbook = format === "csv"
      ? XLSX.read(file.toString("utf8"), { type: "string", raw: false, cellDates: false })
      : XLSX.read(file, { type: "buffer", raw: false, cellDates: false });
  } catch {
    throw new InvalidWorkbookError("PARSE_ERROR", "Could not read this file. Check that it is a valid, uncorrupted workbook.");
  }

  const sheetName = workbook.SheetNames.includes("Retreat Registrations") ? "Retreat Registrations" : workbook.SheetNames[0];
  if (!sheetName) throw new InvalidWorkbookError("EMPTY", "No worksheets found");
  const sheet = workbook.Sheets[sheetName];
  const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: "" });
  const hasAnyContent = grid.some((row) => row.some((cell) => cellToString(cell).trim() !== ""));
  if (!hasAnyContent) throw new InvalidWorkbookError("EMPTY", "No registration rows found");

  let headerIndex = 0;
  let bestCount = -1;
  const scanDepth = Math.min(grid.length, 5);
  for (let i = 0; i < scanDepth; i++) {
    const count = (grid[i] ?? []).map((h) => normalizeHeader(cellToString(h).trim())).filter(Boolean).length;
    if (count > bestCount) { bestCount = count; headerIndex = i; }
  }

  const rawHeaders = (grid[headerIndex] ?? []).map(cellToString);
  const headers = rawHeaders.map((h) => h.trim()).filter(Boolean);
  const mapped = rawHeaders.map((h) => normalizeHeader(h.trim()));
  const mappedKeys = new Set(mapped.filter(Boolean));
  const missing = FIELD_KEYS.filter((key) => !mappedKeys.has(key));
  if (missing.length) throw new InvalidWorkbookError("MISSING_COLUMNS", `Missing required columns: ${missing.join(", ")}`);

  const rows: RawRow[] = [];
  for (let i = headerIndex + 1; i < grid.length; i++) {
    const source = grid[i] ?? [];
    if (!source.some((cell) => cellToString(cell).trim() !== "")) continue;
    const values = emptyValues();
    for (let c = 0; c < rawHeaders.length; c++) {
      const key = mapped[c];
      if (key) values[key] = cellToString(source[c] ?? "");
    }
    rows.push({ index: i + 1, values });
  }

  return {
    sheetName,
    headers,
    rows,
    totalRows: rows.length,
    fileHash: createHash("sha256").update(file).digest("hex"),
  };
}
