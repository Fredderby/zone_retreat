import { NextResponse } from "next/server";
import { getRegistration } from "@/lib/registration-query";
import { registrationToRaw } from "@/lib/validation/registration";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET(_req: Request, ctx: RouteContext<"/api/diet/[id]">) {
  try { await requirePermission("diet:read"); } catch { return NextResponse.json({ error: "Forbidden" }, { status: 403 }); }
  const { id } = await ctx.params;
  // `getRegistration` returns all original 25 fields plus verification. We require diet permission here, not registration permission.
  const registration = await getRegistration(id); if (!registration) return NextResponse.json({ error: "Registration not found" }, { status: 404 });
  const sections = {
    personalInformation: ["timestamp", "fullName", "gender", "ageGroup"], contactInformation: ["email", "contactNumber", "whatsappNumber", "residentialArea"],
    churchInformation: ["localAssembly", "district", "regionGroup", "departmentUnit", "churchStatus"], attendanceInformation: ["intention", "attendanceMode", "partialAttendanceDays"],
    dependantsInformation: ["hasDependants", "dependantsCount"], foodAllergiesAndDietaryRequirements: ["allergies", "allergensSpecified", "avoidances"],
    accommodationRequirements: ["accommodation", "accommodationDetails"], specialAssistanceRequirements: ["assistance", "assistanceDetails"], verificationInformation: ["registrationCode", "verificationStatus", "verifiedAt", "verifiedByName"],
  };
  return NextResponse.json({ registration, originalFields: registrationToRaw(registration), sections });
}

// Type re-export for consumers that want discriminated API errors.
export type DietDetailError = ForbiddenError;
