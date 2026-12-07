import { NextResponse } from "next/server";
import { z } from "zod";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { issueResetToken } from "@/lib/users";
import { safeLogError } from "@/lib/safe-error";

const schema = z.object({ userId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const actor = await requirePermission("users:write");
    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const result = await issueResetToken(parsed.data.userId, actor.id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error("RESET_TOKEN_ISSUE_ERROR", safeLogError(error)); return NextResponse.json({ error: "Could not issue reset token. Check that the selected user exists." }, { status: 400 });
  }
}
