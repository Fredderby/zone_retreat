import { NextResponse } from "next/server";
import type { Prisma, ReviewStatus, ReviewType } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET(request: Request) {
  try { await requirePermission("import:write"); } catch (error) { return NextResponse.json({ error: error instanceof ForbiddenError ? error.message : "Unauthorized" }, { status: 403 }); }
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") ?? 20) || 20));
  const type = url.searchParams.get("type") ?? undefined;
  const status = url.searchParams.get("status") ?? "PENDING";
  const allowedType: ReviewType | undefined = type === "SAME_CONTACT_DIFF_NAME" || type === "SAME_NAME_DIFF_CONTACT" || type === "MISSING_CONTACT" ? type : undefined;
  const statuses = new Set(["PENDING", "KEPT_AS_IS", "CORRECTED", "DISMISSED"]);
  const statusFilter: ReviewStatus | undefined = status === "ALL" ? undefined : statuses.has(status) ? (status as ReviewStatus) : "PENDING";

  const where: Prisma.DuplicateReviewWhereInput = { ...(allowedType ? { type: allowedType } : {}), ...(statusFilter ? { status: statusFilter } : {}) };
  const [reviews, total] = await Promise.all([
    prisma.duplicateReview.findMany({
      where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: "desc" },
    }),
    prisma.duplicateReview.count({ where }),
  ]);

  const existingIds = [...new Set(reviews.map((r) => r.existingRegistrationId).filter(Boolean))] as string[];
  const existing = existingIds.length
    ? await prisma.registration.findMany({ where: { id: { in: existingIds } }, select: { id: true, fullNameRaw: true, normalizedName: true, contactRaw: true, normalizedPhone: true, whatsappRaw: true, localAssemblyRaw: true, districtRaw: true, regionGroupRaw: true } })
    : [];
  const byId = new Map(existing.map((e) => [e.id, e]));

  return NextResponse.json({
    total, page, pageSize,
    rows: reviews.map((review) => ({
      ...review,
      candidate: JSON.parse(review.candidateJson || "{}") as unknown,
      existingRegistration: review.existingRegistrationId ? byId.get(review.existingRegistrationId) ?? null : null,
    })),
  });
}
