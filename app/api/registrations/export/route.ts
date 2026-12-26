import * as XLSX from "xlsx";
import { NextResponse } from "next/server";
import { listRegistrationsForExport } from "@/lib/registration-query";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { listParamsSchema } from "@/lib/validation/registration";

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

    const sheet = XLSX.utils.json_to_sheet(rows);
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
