import { prisma } from "./db";

export const ONSITE_REGISTRATION_KEY = "onsiteRegistrationEnabled";

export class OnsiteRegistrationSettingError extends Error {
  constructor(message = "Could not update on-site registration.") {
    super(message);
    this.name = "OnsiteRegistrationSettingError";
  }
}

export type OnsiteRegistrationState = {
  enabled: boolean;
  updatedById: string | null;
  updatedByName: string | null;
  updatedAt: string | null;
};

export function parseOnsiteRegistrationEnabled(valueJson: string | null | undefined): boolean {
  if (!valueJson) return false;
  try {
    return JSON.parse(valueJson) === true;
  } catch {
    return valueJson.trim() === "true";
  }
}

export async function getOnsiteRegistrationState(): Promise<OnsiteRegistrationState> {
  const row = await prisma.appSetting.findUnique({ where: { key: ONSITE_REGISTRATION_KEY } });
  const enabled = parseOnsiteRegistrationEnabled(row?.valueJson);
  let updatedByName: string | null = null;
  if (row?.updatedById) {
    const user = await prisma.user.findUnique({ where: { id: row.updatedById }, select: { name: true, email: true } });
    updatedByName = user?.name || user?.email || null;
  }
  return { enabled, updatedById: row?.updatedById ?? null, updatedByName, updatedAt: row?.updatedAt?.toISOString() ?? null };
}

export async function isOnsiteRegistrationEnabled(): Promise<boolean> {
  const row = await prisma.appSetting.findUnique({ where: { key: ONSITE_REGISTRATION_KEY }, select: { valueJson: true } });
  return parseOnsiteRegistrationEnabled(row?.valueJson);
}

export async function setOnsiteRegistrationEnabled(enabled: boolean, actorId: string): Promise<OnsiteRegistrationState> {
  await prisma.appSetting.upsert({
    where: { key: ONSITE_REGISTRATION_KEY },
    create: { key: ONSITE_REGISTRATION_KEY, valueJson: JSON.stringify(enabled), updatedById: actorId },
    update: { valueJson: JSON.stringify(enabled), updatedById: actorId },
  });
  return getOnsiteRegistrationState();
}
