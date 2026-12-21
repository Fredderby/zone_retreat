import type { UserRole } from "@/generated/prisma/client";

export const ALL_PERMISSIONS = [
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
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
};

export class ForbiddenError extends Error {
  constructor() {
    super("You do not have permission to perform this action.");
    this.name = "ForbiddenError";
  }
}

export const PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  SUPER_ADMIN: ALL_PERMISSIONS,
  ADMIN: [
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
    "audit:read",
  ],
  REGISTRATION_OFFICER: [
    "dashboard:read",
    "registrations:read",
    "registrations:create",
    "reports:read",
    "verification:read",
    "verification:write",
    "headcount:read",
    "headcount:write",
  ],
  VERIFIER: [
    "dashboard:read",
    "registrations:read",
    "registrations:create",
    "verification:read",
    "verification:write",
  ],
  CATERING_OFFICER: ["dashboard:read", "diet:read", "diet:export"],
  VIEWER: ["dashboard:read", "analytics:read"],
};

export async function requireUser(): Promise<SessionUser> {
  const { getSessionUser } = await import("./auth");
  const user = await getSessionUser();
  if (!user) throw new ForbiddenError();
  return user;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  if (!PERMISSIONS[user.role].includes(permission)) throw new ForbiddenError();
  return user;
}
