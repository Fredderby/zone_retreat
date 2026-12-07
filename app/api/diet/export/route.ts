import * as XLSX from "xlsx";
import { NextResponse } from "next/server";
import { listDietRegistrationsForExport } from "@/lib/diet";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET(request: Request) {
  try {
    await requirePermission("diet:export"); const url = new URL(request.url);
    const rows = await listDietRegistrationsForExport({ q: url.searchParams.get("q") ?? undefined, region: url.searchParams.get("region") ?? undefined, district: url.searchParams.get("district") ?? undefined, assembly: url.searchParams.get("assembly") ?? undefined, type: url.searchParams.get("type") ?? undefined });
    const sheetRows = rows.map((r) => ({ RegistrationID: r.registrationCode, FullName: r.fullNameRaw, ContactNumber: r.contactRaw ?? "", Gender: r.gender, LocalAssembly: r.localAssemblyRaw ?? "", District: r.districtRaw ?? "", RegionGroup: r.regionGroupRaw ?? "", FoodAllergies: r.allergiesStatus, SpecificAllergens: r.allergensSpecified ?? "", FoodsIngredientsToAvoid: r.avoidancesRaw || r.avoidancesSpecified || "", AccommodationNeeds: r.accommodationStatus, AccommodationDetails: r.accommodationDetails ?? "", SpecialAssistance: r.assistanceStatus, SpecialAssistanceDetails: r.assistanceDetails ?? "" }));
    const sheet = XLSX.utils.json_to_sheet(sheetRows); const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, sheet, "Special Diet"); const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    return new NextResponse(new Uint8Array(buffer), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="special-diet-${new Date().toISOString().slice(0, 10)}.xlsx"`, "Cache-Control": "no-store" } });
  } catch (error) { if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 }); return NextResponse.json({ error: "Could not export dietary data" }, { status: 400 }); }
}
