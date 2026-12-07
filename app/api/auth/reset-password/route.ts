import { NextResponse } from "next/server";
import { z } from "zod";
import { resetPassword } from "@/lib/users";
import { safeLogError } from "@/lib/safe-error";

const schema = z.object({
  token: z.string().min(32),
  password: z.string().min(12),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json().catch(() => ({}))); if (!parsed.success) return NextResponse.json({ error: "Invalid reset request" }, { status: 400 });
    await resetPassword(parsed.data.token, parsed.data.password); return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : ""; const safeMessages = ["Password must be at least 12 characters", "This reset link is invalid or has expired", "This reset link has already been used"]; console.error("RESET_PASSWORD_ERROR", safeLogError(error)); return NextResponse.json({ error: safeMessages.includes(message) ? message : "Could not reset password. Check token validity + expiry + password requirements." }, { status: 400 });
  }
}
