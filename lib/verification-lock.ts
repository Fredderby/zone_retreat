import { prisma } from "./db";

export const VERIFICATION_LOCK_KEY = "verificationLocked";

export class VerificationLockedError extends Error {
  constructor(message = "Verification is locked by the Super Admin.") {
    super(message);
    this.name = "VerificationLockedError";
  }
}

export type VerificationLockState = {
  locked: boolean;
  updatedById: string | null;
  updatedByName: string | null;
  updatedAt: string | null;
};

export function parseVerificationLocked(valueJson: string | null | undefined): boolean {
  if (!valueJson) return false;
  try {
    return JSON.parse(valueJson) === true;
  } catch {
    return valueJson.trim() === "true";
  }
}

export async function getVerificationLockState(): Promise<VerificationLockState> {
  const row = await prisma.appSetting.findUnique({ where: { key: VERIFICATION_LOCK_KEY } });
  const locked = parseVerificationLocked(row?.valueJson);
  let updatedByName: string | null = null;
  if (row?.updatedById) {
    const user = await prisma.user.findUnique({ where: { id: row.updatedById }, select: { name: true, email: true } });
    updatedByName = user?.name || user?.email || null;
  }
  return { locked, updatedById: row?.updatedById ?? null, updatedByName, updatedAt: row?.updatedAt?.toISOString() ?? null };
}

export async function isVerificationLocked(): Promise<boolean> {
  const row = await prisma.appSetting.findUnique({ where: { key: VERIFICATION_LOCK_KEY }, select: { valueJson: true } });
  return parseVerificationLocked(row?.valueJson);
}

export async function setVerificationLock(locked: boolean, actorId: string): Promise<VerificationLockState> {
  await prisma.appSetting.upsert({
    where: { key: VERIFICATION_LOCK_KEY },
    create: { key: VERIFICATION_LOCK_KEY, valueJson: JSON.stringify(locked), updatedById: actorId },
    update: { valueJson: JSON.stringify(locked), updatedById: actorId },
  });
  return getVerificationLockState();
}

export async function assertVerificationUnlocked(): Promise<void> {
  if (await isVerificationLocked()) throw new VerificationLockedError();
}
