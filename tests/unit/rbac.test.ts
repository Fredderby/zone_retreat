import { describe, expect, it } from "vitest";
import { ALL_PERMISSIONS, PERMISSIONS } from "../../lib/rbac";

describe("PERMISSIONS", () => {
  it("grants SUPER_ADMIN every permission", () => {
    expect(ALL_PERMISSIONS).toEqual([
      "dashboard:read",
      "registrations:read",
      "registrations:create",
      "registrations:write",
      "import:write",
      "analytics:read",
      "analytics:export",
      "reports:read",
      "verification:read",
      "verification:write",
      "verification:reverse",
      "headcount:read",
      "headcount:write",
      "diet:read",
      "diet:export",
      "backups:read",
      "backups:write",
      "backups:restore",
      "users:read",
      "users:write",
      "audit:read",
      "settings:write",
    ]);
    for (const permission of ALL_PERMISSIONS) {
      expect(PERMISSIONS.SUPER_ADMIN).toContain(permission);
    }
  });

  it("lets a registration officer verify but not manage backups", () => {
    expect(PERMISSIONS.ADMIN).toContain("reports:read");
    expect(PERMISSIONS.REGISTRATION_OFFICER).toContain("reports:read");
    expect(PERMISSIONS.VERIFIER).not.toContain("reports:read");
    expect(PERMISSIONS.REGISTRATION_OFFICER).toContain("verification:write");
    expect(PERMISSIONS.REGISTRATION_OFFICER).toContain("registrations:read");
    expect(PERMISSIONS.REGISTRATION_OFFICER).toContain("registrations:create");
    expect(PERMISSIONS.REGISTRATION_OFFICER).not.toContain("registrations:write");
    expect(PERMISSIONS.REGISTRATION_OFFICER).not.toContain("backups:write");
    expect(PERMISSIONS.REGISTRATION_OFFICER).not.toContain("users:write");
  });

  it("lets a verifier access only dashboard, members info, event registration and verification", () => {
    expect([...PERMISSIONS.VERIFIER]).toEqual(["dashboard:read", "registrations:read", "registrations:create", "verification:read", "verification:write"]);
    expect(PERMISSIONS.VERIFIER).not.toContain("registrations:write");
    expect(PERMISSIONS.VERIFIER).not.toContain("verification:reverse");
    expect(PERMISSIONS.VERIFIER).not.toContain("import:write");
    expect(PERMISSIONS.VERIFIER).not.toContain("users:read");
    expect(PERMISSIONS.VERIFIER).not.toContain("settings:write");
    expect(PERMISSIONS.CATERING_OFFICER).not.toContain("registrations:create");
  });

  it("lets a catering officer export diet data but not edit registrations", () => {
    expect(PERMISSIONS.CATERING_OFFICER).toContain("diet:export");
    expect(PERMISSIONS.CATERING_OFFICER).toContain("diet:read");
    expect(PERMISSIONS.CATERING_OFFICER).not.toContain("registrations:create");
    expect(PERMISSIONS.CATERING_OFFICER).not.toContain("registrations:write");
  });

  it("grants viewers read-only dashboard and analytics access", () => {
    expect(PERMISSIONS.VIEWER).toContain("dashboard:read");
    expect(PERMISSIONS.VIEWER).toContain("analytics:read");
    expect(PERMISSIONS.VIEWER).not.toContain("verification:write");
    expect(PERMISSIONS.VIEWER).not.toContain("import:write");
  });
});
