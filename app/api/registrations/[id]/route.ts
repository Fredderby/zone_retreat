import { NextResponse } from "next/server";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { deleteRegistration, getRegistration, updateRegistration } from "@/lib/registration-query";
import { registrationEditSchema } from "@/lib/validation/registration";

export async function GET(_req: Request, ctx: RouteContext<"/api/registrations/[id]">) {
  try {
    await requirePermission("registrations:read");
    const { id } = await ctx.params;
    const registration = await getRegistration(id);
    if (!registration) return NextResponse.json({ error: "Registration not found" }, { status: 404 });
    return NextResponse.json(registration);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load registration" }, { status: 404 });
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/registrations/[id]">) {
  try {
    const actor = await requirePermission("registrations:write");
    const { id } = await ctx.params;
    const parsed = registrationEditSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid registration details" }, { status: 400 });
    const registration = await updateRegistration(id, parsed.data, actor.id);
    return NextResponse.json(registration);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    if (error instanceof Error && error.message === "Registration not found.") return NextResponse.json({ error: error.message }, { status: 404 });
    return NextResponse.json({ error: "Could not update registration. Check for duplicate name + contact, invalid values, or an already resolved conflict." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/registrations/[id]">) {
  try {
    const actor = await requirePermission("registrations:read");
    if (actor.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Only the Super Admin can delete registration entries." }, { status: 403 });
    }
    const { id } = await ctx.params;
    const deleted = await deleteRegistration(id, actor.id);
    if (!deleted) return NextResponse.json({ error: "Registration not found" }, { status: 404 });
    return NextResponse.json({ ok: true, id: deleted.id, registrationCode: deleted.registrationCode });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not delete registration" }, { status: 400 });
  }
}