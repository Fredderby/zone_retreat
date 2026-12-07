import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ForbiddenError, requirePermission } from "@/lib/rbac";

export async function GET(request: Request) {
  try {
    await requirePermission("audit:read"); const url = new URL(request.url); const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1); const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") ?? 50) || 50)); const q = (url.searchParams.get("q") ?? "").trim(); const action = (url.searchParams.get("action") ?? "").trim(); const entityType = (url.searchParams.get("entityType") ?? "").trim();
    let matchingUserIds: string[] = [];
    if (q) matchingUserIds = (await prisma.user.findMany({ where: { OR: [{ name: { contains: q } }, { email: { contains: q } }] }, select: { id: true }, take: 100 })).map((u) => u.id);
    const where = { ...(action ? { action: { contains: action } } : {}), ...(entityType ? { entityType } : {}), ...(q ? { OR: [{ action: { contains: q } }, { entityType: { contains: q } }, { entityId: { contains: q } }, { detailsJson: { contains: q } }, ...(matchingUserIds.length ? [{ userId: { in: matchingUserIds } }] : [])] } : {}) };
    const [rows, total, actions, entityTypes] = await Promise.all([prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }), prisma.auditLog.count({ where }), prisma.auditLog.findMany({ select: { action: true }, distinct: ["action"], take: 200 }), prisma.auditLog.findMany({ select: { entityType: true }, distinct: ["entityType"], take: 100 })]);
    const userIds = [...new Set(rows.map((r) => r.userId).filter(Boolean))] as string[]; const users = userIds.length ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } }) : []; const userMap = new Map(users.map((u) => [u.id, u.name || u.email]));
    return NextResponse.json({ total, page, pageSize, rows: rows.map((r) => { let details: unknown = null; try { details = r.detailsJson ? JSON.parse(r.detailsJson) as unknown : null; } catch { details = r.detailsJson; } return { id: r.id, userId: r.userId, user: r.userId ? userMap.get(r.userId) ?? "Unknown user" : "System", action: r.action, entityType: r.entityType, entityId: r.entityId, details, ip: r.ip, userAgent: r.userAgent, createdAt: r.createdAt.toISOString() }; }), filters: { actions: actions.map((a) => a.action).sort(), entityTypes: entityTypes.map((e) => e.entityType).sort() } });
  } catch (error) { if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 }); return NextResponse.json({ error: "Could not load audit log" }, { status: 500 }); }
}
