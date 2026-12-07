import { NextResponse } from "next/server";
import { z } from "zod";
import { resetPassword } from "@/lib/users";

const schema = z.object({
  token: z.string().min(32),
  password: z.string().min(12),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid reset request" }, { status: 400 });
  try {
    await resetPassword(parsed.data.token, parsed.data.password);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not reset password" },
      { status: 400 },
    );
  }
}
