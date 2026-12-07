import { NextResponse } from "next/server";
import { z } from "zod";
import { commitImport, InvalidWorkbookError } from "@/lib/import/commit";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

const schema = z.object({ batchId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const actor = await requirePermission("import:write");
    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid import request" }, { status: 400 });
    const summary = await commitImport(parsed.data.batchId, actor.id);
    return NextResponse.json(summary);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    if (error instanceof InvalidWorkbookError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("IMPORT_COMMIT_ERROR", { name: error instanceof Error ? error.name : "UnknownError" });
    return NextResponse.json({ error: "Import failed. No records were added. Please check the file and try again." }, { status: 400 });
  }
}
