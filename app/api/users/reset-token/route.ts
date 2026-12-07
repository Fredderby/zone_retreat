import { NextResponse } from "next/server";
import { z } from "zod";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { issueResetToken } from "@/lib/users";

const schema = z.object({ userId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const actor = await requirePermission("users:write");
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const result = await issueResetToken(parsed.data.userId, actor.id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not issue reset token" },
      { status: 400 },
    );
  }
}
