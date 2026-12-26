import * as XLSX from "xlsx";
import { NextResponse } from "next/server";
import { listRegistrationsForExport } from "@/lib/registration-query";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { listParamsSchema } from "@/lib/validation/registration";

const EXPORT_COLUMNS: { key: string; label: string; value: (row: Record<string, string | number | boolean | null>) => string }[] = [
  { key: "fullNameRaw", label: "Full name", value: (row) => text(row.fullNameRaw, "Unnamed registration") },
  { key: "gender", label: "Gender", value: (row) => genderLabel(row.gender) },
  { key: "ageGroup", label: "Age", value: (row) => text(row.ageGroup) },
  { key: "contactRaw", label: "Contact", value: (row) => text(row.contactRaw) },
  { key: "regionGroupRaw", label: "Group", value: (row) => text(row.regionGroupRaw) },
  { key: "departmentUnit", label: "Role status", value: (row) => text(row.departmentUnit) },
  { key: "churchStatusRaw", label: "Category", value: (row) => text(row.churchStatusRaw) },
  { key: "verificationStatus", label: "Verification", value: (row) => (text(row.verificationStatus, "UNVERIFIED").toUpperCase() === "VERIFIED" ? "Verified" : "Pending") },
];

function text(value: unknown, fallback = "—"): string {
  const trimmed = String(value ?? "").trim();
  return trimmed || fallback;
}
function genderLabel(value: unknown): string {
  const normalized = text(value, "UNKNOWN").toUpperCase();
  if (normalized === "MALE") return "Male";
  if (normalized === "FEMALE") return "Female";
  if (normalized === "OTHER") return "Other";
  return "Unknown";
}
function selectedExportRows(rows: Record<string, string | number | boolean | null>[], columnsParam: string | null): Record<string, string>[] | null {
  if (!columnsParam) return null;
  const requested = columnsParam.split(",").map((key) => key.trim()).filter(Boolean);
  const columns = EXPORT_COLUMNS.filter((column) => requested.includes(column.key));
  if (!columns.length) return null;
  return rows.map((row) => Object.fromEntries(columns.map((column) => [column.label, column.value(row)])));
}

export async function GET(request: Request) {
  try {
    await requirePermission("registrations:read"); // exports of registration data are allowed only for authorised roles; stricter export permission can wrap this
    const url = new URL(request.url);
    const params = listParamsSchema.parse(Object.fromEntries(url.searchParams));
    const rows = await listRegistrationsForExport(params);

    if (url.searchParams.get("format") === "json") {
      return NextResponse.json(
        { rows, total: rows.length, generatedAt: new Date().toISOString() },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const selectedRows = selectedExportRows(rows, url.searchParams.get("columns"));
    const sheet = XLSX.utils.json_to_sheet(selectedRows ?? rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Registrations");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="registrations-${new Date().toISOString().slice(0, 10)}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not export registrations" }, { status: 400 });
  }
}
