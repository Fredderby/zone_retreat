import { NextResponse } from "next/server";
import { listParamsSchema } from "@/lib/validation/registration";
import { listRegistrations } from "@/lib/registration-query";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET(request: Request) {
  try {
    await requirePermission("registrations:read");
    const params = listParamsSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    return NextResponse.json(await listRegistrations(params));
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Invalid registration query" }, { status: 400 });
  }
}
