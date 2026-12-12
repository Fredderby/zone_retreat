import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

const createSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(12),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "REGISTRATION_OFFICER", "VERIFIER", "CATERING_OFFICER", "VIEWER"]),
});

export async function GET() {
  try {
    await requirePermission("users:read");
  } catch (error) {
    return error instanceof ForbiddenError
      ? NextResponse.json({ error: error.message }, { status: 403 })
      : NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(users);
}

export async function POST(request: Request) {
  try {
    const actor = await requirePermission("users:write");
    const parsed = createSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid user details" }, { status: 400 });

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        role: parsed.data.role,
        passwordHash,
      },
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
    });
    await logAudit({
      userId: actor.id,
      action: "USER_CREATED",
      entityType: "User",
      entityId: user.id,
      details: { email: user.email, role: user.role },
    });
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not create user" }, { status: 400 });
  }
}
