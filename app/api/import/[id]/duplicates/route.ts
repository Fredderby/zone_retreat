import { NextResponse } from "next/server";
import { scanImport } from "@/lib/import/commit";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { safeLogError } from "@/lib/safe-error";

export async function POST(_req: Request, ctx: RouteContext<"/api/import/[id]/duplicates">) {
  try {
    await requirePermission("import:write");
    const { id } = await ctx.params;
    const scan = await scanImport(id);
    return NextResponse.json(scan);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error("IMPORT_DUPLICATE_SCAN_ERROR", safeLogError(error)); return NextResponse.json({ error: "Could not check duplicates. No records were changed." }, { status: 400 });
  }
}
