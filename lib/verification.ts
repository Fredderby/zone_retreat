import { prisma } from "./db";
import { assertVerificationUnlocked } from "./verification-lock";

export async function markVerified(id: string, actorId: string): Promise<{ ok: boolean; reason?: string }> {
  await assertVerificationUnlocked();
  const verifiedAt = new Date();
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.registration.updateMany({
      where: { id, verificationStatus: "UNVERIFIED" },
      data: { verificationStatus: "VERIFIED", verifiedAt, verifiedById: actorId },
    });
    if (claimed.count !== 1) return { ok: false, reason: "This participant has already been verified." };

    await tx.verificationEvent.create({ data: { registrationId: id, fromStatus: "UNVERIFIED", toStatus: "VERIFIED", actorId, createdAt: verifiedAt } });
    await tx.auditLog.create({ data: { userId: actorId, action: "VERIFICATION", entityType: "Registration", entityId: id, detailsJson: JSON.stringify({ verifiedAt }) } });
    return { ok: true };
  }, { timeout: 15000, maxWait: 10000 });
}

export async function reverseVerification(id: string, reason: string, actorId: string): Promise<void> {
  await assertVerificationUnlocked();
  const trimmed = reason.trim();
  if (trimmed.length < 5) throw new Error("A reversal reason of at least 5 characters is required.");

  await prisma.$transaction(async (tx) => {
    const reversalAt = new Date();
    const claimed = await tx.registration.updateMany({
      where: { id, verificationStatus: "VERIFIED" },
      data: { verificationStatus: "UNVERIFIED", verifiedAt: null, verifiedById: null },
    });
    if (claimed.count !== 1) throw new Error("This participant is not currently verified.");

    await tx.verificationEvent.create({ data: { registrationId: id, fromStatus: "VERIFIED", toStatus: "UNVERIFIED", reason: trimmed, actorId, createdAt: reversalAt } });
    await tx.auditLog.create({ data: { userId: actorId, action: "VERIFICATION_REVERSAL", entityType: "Registration", entityId: id, detailsJson: JSON.stringify({ reason: trimmed, reversalAt }) } });
  }, { timeout: 15000, maxWait: 10000 });
}
