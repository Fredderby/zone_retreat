import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { FIELD_KEYS, type FieldKey } from "../../lib/normalize";
import { buildRegistration } from "../../lib/import/commit";
import { prisma } from "../../lib/db";
import { updateRegistration } from "../../lib/registration-query";

const createdIds: string[] = [];
const blank = Object.fromEntries(FIELD_KEYS.map((key) => [key, ""])) as Record<FieldKey, string>;

afterAll(async () => { for (const id of createdIds) { await prisma.auditLog.deleteMany({ where: { entityId: id } }); await prisma.registration.deleteMany({ where: { id } }); } await prisma.$disconnect(); });

describe("registration minimal patch", () => {
  it("changes only explicitly supplied raw + derived fields; untouched raw + derived + null/blank fields stay identical", async () => {
    const id = randomUUID(); createdIds.push(id); const suffix = randomUUID(); const original = buildRegistration({ ...blank }, 0, `test-${suffix}`, `test-${suffix}`); original.id = id; original.registrationCode = `RT-${suffix.slice(0, 8)}`; original.normalizedName = `minimal patch ${suffix}`; original.fullNameRaw = `Minimal Patch ${suffix}`; original.normalizedPhone = null; original.phoneHash = null; original.importBatchId = null; original.churchStatusRaw = null; original.genderRaw = null; original.intentionRaw = null; original.attendanceModeRaw = null; original.hasDependantsRaw = null; original.allergiesRaw = null; original.avoidancesRaw = null; original.accommodationRaw = null; original.assistanceRaw = null; original.createdById = `test-${suffix}`; original.updatedById = `test-${suffix}`;
    await prisma.registration.create({ data: original }); const before = await prisma.registration.findUniqueOrThrow({ where: { id } }); const snapshot = JSON.parse(JSON.stringify(before)) as Record<string, unknown>;
    await updateRegistration(id, { fullName: `Minimal Patch ${suffix} Renamed` }, `test-actor-${suffix}`); const after = await prisma.registration.findUniqueOrThrow({ where: { id } }); const serialized = JSON.parse(JSON.stringify(after)) as Record<string, unknown>;
    const explicitlyAffected = new Set(["fullNameRaw", "normalizedName", "updatedAt", "updatedById"]); for (const key of Object.keys(snapshot)) if (!explicitlyAffected.has(key)) expect(serialized[key], key).toEqual(snapshot[key]); expect(serialized.fullNameRaw).toBe(`Minimal Patch ${suffix} Renamed`); expect(serialized.updatedById).toBe(`test-actor-${suffix}`);
  });
});
