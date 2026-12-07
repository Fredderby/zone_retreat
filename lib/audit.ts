import { headers } from "next/headers";
import { prisma } from "./db";

export type AuditInput = {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ip?: string | null;
  userAgent?: string | null;
  createdAt?: Date;
};

export async function logAudit(input: AuditInput): Promise<void> {
  let ip = input.ip ?? null;
  let userAgent = input.userAgent ?? null;
  if (!ip || !userAgent) {
    try {
      const h = await headers();
      ip = ip ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
      userAgent = userAgent ?? h.get("user-agent") ?? null;
    } catch {
      // Called outside a request context (scripts/tests): headers are optional.
    }
  }

  await prisma.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      detailsJson: input.details ? JSON.stringify(input.details) : null,
      ip,
      userAgent,
      createdAt: input.createdAt,
    },
  });
}
