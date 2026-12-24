import { prisma } from "./db";

export const PUBLIC_REGISTRATION_KEY = "publicRegistrationEnabled";
export const PUBLIC_RATE_WINDOW_MS = 10 * 60 * 1000;
export const PUBLIC_RATE_MAX = 5;
const MIN_FILL_MS = 700;
const MAX_FORM_AGE_MS = 12 * 60 * 60 * 1000;

export function parsePublicRegistrationEnabled(valueJson: string | null | undefined): boolean {
  if (!valueJson) return true;
  try {
    return JSON.parse(valueJson) !== false;
  } catch {
    return valueJson.trim().toLowerCase() !== "false";
  }
}

export async function isPublicRegistrationEnabled(): Promise<boolean> {
  const row = await prisma.appSetting.findUnique({ where: { key: PUBLIC_REGISTRATION_KEY }, select: { valueJson: true } });
  return parsePublicRegistrationEnabled(row?.valueJson);
}

export async function setPublicRegistrationEnabled(enabled: boolean, actorId: string): Promise<boolean> {
  await prisma.appSetting.upsert({
    where: { key: PUBLIC_REGISTRATION_KEY },
    create: { key: PUBLIC_REGISTRATION_KEY, valueJson: JSON.stringify(enabled), updatedById: actorId },
    update: { valueJson: JSON.stringify(enabled), updatedById: actorId },
  });
  return enabled;
}

const rateBuckets = new Map<string, number[]>();

export function checkPublicRegistrationRateLimit(
  key: string,
  now = Date.now(),
  windowMs = PUBLIC_RATE_WINDOW_MS,
  max = PUBLIC_RATE_MAX,
): { allowed: boolean; retryAfterSeconds: number } {
  const cutoff = now - windowMs;
  const hits = (rateBuckets.get(key) ?? []).filter((time) => time > cutoff);
  if (hits.length >= max) {
    rateBuckets.set(key, hits);
    const retryAfterSeconds = Math.max(1, Math.ceil(((hits[0] ?? now) + windowMs - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  if (rateBuckets.size > 5000) {
    for (const [bucketKey, bucketHits] of rateBuckets) {
      if (!bucketHits.some((time) => time > cutoff)) rateBuckets.delete(bucketKey);
    }
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetPublicRegistrationRateLimit(): void {
  rateBuckets.clear();
}

export function validatePublicSubmissionMeta(input: { website?: string | null; formStartedAt?: number | null }, now = Date.now()): string | null {
  if (typeof input.website === "string" && input.website.trim()) return "Invalid submission.";
  if (typeof input.formStartedAt !== "number" || !Number.isFinite(input.formStartedAt)) return "Please reload the form and try again.";
  const elapsed = now - input.formStartedAt;
  if (elapsed < MIN_FILL_MS) return "Please wait a moment and try again.";
  if (elapsed > MAX_FORM_AGE_MS) return "This form has expired. Please reload the page and try again.";
  return null;
}
