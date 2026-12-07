import { NextResponse } from "next/server";
import { scanImport } from "@/lib/import/commit";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function POST(_req: Request, ctx: RouteContext<"/api/import/[id]/duplicates">) {
  try {
    await requirePermission("import:write");
    const { id } = await ctx.params;
    const scan = await scanImport(id);
    return NextResponse.json(scan);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not check duplicates" }, { status: 400 });
  }
}
