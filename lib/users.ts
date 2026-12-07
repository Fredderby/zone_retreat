import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { logAudit } from "./audit";
import { prisma } from "./db";

const TOKEN_TTL_MS = 30 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function seedAdmin(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || "Super Admin";

  if (!email || !password) {
    throw new Error(
      "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env, or pass --email and --password to npm run seed:admin",
    );
  }
  if (password.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    create: { email, name, passwordHash, role: "SUPER_ADMIN", active: true },
    update: { name, passwordHash, role: "SUPER_ADMIN", active: true },
  });
  await logAudit({
    action: "ADMIN_SEEDED",
    entityType: "User",
    entityId: email,
    details: { email },
  });
}

export async function issueResetToken(
  userId: string,
  actorId: string,
): Promise<{ token: string }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  const token = randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      createdById: actorId,
    },
  });
  await logAudit({
    userId: actorId,
    action: "RESET_TOKEN_ISSUED",
    entityType: "User",
    entityId: user.id,
    details: { email: user.email },
  });
  return { token };
}

export async function resetPassword(token: string, password: string): Promise<void> {
  if (password.length < 12) throw new Error("Password must be at least 12 characters");
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.$transaction(
    async (tx) => {
      const record = await tx.passwordResetToken.findUnique({
        where: { tokenHash: hashToken(token) },
      });
      if (!record || record.usedAt || record.expiresAt < new Date()) {
        throw new Error("This reset link is invalid or has expired");
      }

      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      if (claimed.count !== 1) throw new Error("This reset link has already been used");

      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      });
      await tx.auditLog.create({
        data: {
          userId: record.userId,
          action: "PASSWORD_RESET",
          entityType: "User",
          entityId: record.userId,
        },
      });
    },
    { timeout: 20000, maxWait: 10000 },
  );
}
