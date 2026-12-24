import { beforeEach, describe, expect, it } from "vitest";
import { publicEventRegistrationSchema } from "../../lib/event-registration";
import {
  checkPublicRegistrationRateLimit,
  parsePublicRegistrationEnabled,
  resetPublicRegistrationRateLimit,
  validatePublicSubmissionMeta,
} from "../../lib/public-registration";

const valid = { fullName: "Ama Mensah", contact: "0244000000", gender: "FEMALE", group: "Ablekuma", ageGroup: "18–25 years", roleStatus: "Member", category: "Adult" };

describe("public event registration schema", () => {
  it("accepts the same participant fields without any on-site verification option", () => {
    const parsed = publicEventRegistrationSchema.parse({ ...valid, website: "", formStartedAt: 123 });
    expect(parsed.fullName).toBe("Ama Mensah");
    expect(parsed.contact).toBe("0244000000");
    expect(parsed.website).toBe("");
    expect("attendeeOnSite" in parsed).toBe(false);
    expect(publicEventRegistrationSchema.safeParse({ ...valid, gender: "OTHER" }).success).toBe(false);
  });

  it("still treats contact as optional only for children below 12", () => {
    expect(publicEventRegistrationSchema.safeParse({ ...valid, ageGroup: "Below 12 years", contact: "" }).success).toBe(true);
    expect(publicEventRegistrationSchema.safeParse({ ...valid, contact: "" }).success).toBe(false);
  });
});

describe("public registration meta validation", () => {
  const now = 1_800_000_000_000;
  it("accepts a normal human submission", () => {
    expect(validatePublicSubmissionMeta({ website: "", formStartedAt: now - 2000 }, now)).toBeNull();
  });
  it("rejects honeypot, missing timestamps, too-fast and expired submissions", () => {
    expect(validatePublicSubmissionMeta({ website: "https://spam.example", formStartedAt: now - 2000 }, now)).toMatch(/invalid/i);
    expect(validatePublicSubmissionMeta({ website: "", formStartedAt: undefined }, now)).toMatch(/reload/i);
    expect(validatePublicSubmissionMeta({ website: "", formStartedAt: now - 200 }, now)).toMatch(/wait/i);
    expect(validatePublicSubmissionMeta({ website: "", formStartedAt: now - 13 * 60 * 60 * 1000 }, now)).toMatch(/expired/i);
  });
});

describe("public registration rate limit", () => {
  beforeEach(() => resetPublicRegistrationRateLimit());
  it("allows five attempts per window per client and blocks the sixth", () => {
    const now = 1_800_000_000_000;
    for (let i = 0; i < 5; i++) expect(checkPublicRegistrationRateLimit("1.2.3.4", now + i).allowed).toBe(true);
    const blocked = checkPublicRegistrationRateLimit("1.2.3.4", now + 10);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(checkPublicRegistrationRateLimit("5.6.7.8", now + 10).allowed).toBe(true);
  });
  it("allows again once the window has passed", () => {
    const now = 1_800_000_000_000;
    for (let i = 0; i < 5; i++) checkPublicRegistrationRateLimit("1.2.3.4", now);
    expect(checkPublicRegistrationRateLimit("1.2.3.4", now + 10).allowed).toBe(false);
    expect(checkPublicRegistrationRateLimit("1.2.3.4", now + 10 * 60 * 1000 + 1).allowed).toBe(true);
  });
});

describe("public registration enabled setting", () => {
  it("defaults to enabled unless explicitly disabled", () => {
    expect(parsePublicRegistrationEnabled(undefined)).toBe(true);
    expect(parsePublicRegistrationEnabled(null)).toBe(true);
    expect(parsePublicRegistrationEnabled("true")).toBe(true);
    expect(parsePublicRegistrationEnabled("false")).toBe(false);
    expect(parsePublicRegistrationEnabled(JSON.stringify(false))).toBe(false);
    expect(parsePublicRegistrationEnabled(JSON.stringify(true))).toBe(true);
  });
});
