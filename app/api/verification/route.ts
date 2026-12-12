import { NextResponse } from "next/server";
import type { Prisma, VerificationStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { isVerificationLocked } from "@/lib/verification-lock";

export async function GET(request: Request) {
  try {
    await requirePermission("verification:read");
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    const region = (url.searchParams.get("region") ?? "").trim();
    const district = (url.searchParams.get("district") ?? "").trim();
    const assembly = (url.searchParams.get("assembly") ?? "").trim();
    const verificationStatus = url.searchParams.get("verificationStatus") ?? url.searchParams.get("status") ?? undefined;
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") ?? 25) || 25));
    const digits = q.replace(/\D/g, "");

    const verifiedFilter: VerificationStatus | undefined = verificationStatus === "VERIFIED" || verificationStatus === "UNVERIFIED" ? verificationStatus : undefined;
    const where: Prisma.RegistrationWhereInput = {
      ...(q ? { OR: [
        { id: { contains: q } }, { registrationCode: { contains: q } }, { normalizedName: { contains: q.toLowerCase() } }, { fullNameRaw: { contains: q } },
        { contactRaw: { contains: q } }, ...(digits ? [{ normalizedPhone: { contains: digits } }, { normalizedWhatsapp: { contains: digits } }] : []), { whatsappRaw: { contains: q } },
      ] } : {}),
      ...(region ? { normalizedRegionGroup: region.trim().toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim() } : {}),
      ...(district ? { normalizedDistrict: district.trim().toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim() } : {}),
      ...(assembly ? { normalizedLocalAssembly: assembly.trim().toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim() } : {}),
      ...(verifiedFilter ? { verificationStatus: verifiedFilter } : {}),
    };

    const [rows, total, verified, verifiedIds] = await Promise.all([
      prisma.registration.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
        select: { id: true, registrationCode: true, fullNameRaw: true, gender: true, contactRaw: true, normalizedPhone: true, whatsappRaw: true, normalizedWhatsapp: true, localAssemblyRaw: true, districtRaw: true, regionGroupRaw: true, verificationStatus: true, verifiedAt: true, verifiedById: true, createdAt: true },
      }),
      prisma.registration.count({ where }),
      prisma.registration.count({ where: { verificationStatus: "VERIFIED" } }),
      prisma.registration.findMany({ where: { verifiedById: { not: null } }, select: { verifiedById: true }, distinct: ["verifiedById"], take: 100 }),
    ]);

    const verifierIds = [...new Set([...rows.map((r) => r.verifiedById), ...verifiedIds.map((v) => v.verifiedById)].filter(Boolean))] as string[];
    const verifiers = verifierIds.length ? await prisma.user.findMany({ where: { id: { in: verifierIds } }, select: { id: true, name: true, email: true } }) : [];
    const verifierMap = new Map(verifiers.map((v) => [v.id, v.name || v.email]));

    // Summary intentionally reflects the whole event, not just filtered rows.
    const totalRegistered = await prisma.registration.count();
    const verificationLocked = await isVerificationLocked();
    return NextResponse.json({
      verificationLocked,
      summary: { total: totalRegistered, verified, unverified: totalRegistered - verified, percentage: totalRegistered ? Math.round((verified / totalRegistered) * 1000) / 10 : 0 },
      total, page, pageSize,
      rows: rows.map((r) => ({ ...r, verifiedBy: r.verifiedById ? verifierMap.get(r.verifiedById) ?? "Unknown officer" : null, verifiedAt: r.verifiedAt?.toISOString() ?? null, createdAt: r.createdAt.toISOString() })),
      filters: { regions: await prisma.registration.findMany({ where: { regionGroupRaw: { not: null } }, select: { regionGroupRaw: true }, distinct: ["regionGroupRaw"], take: 200 }).then((v) => v.map((x) => x.regionGroupRaw).filter(Boolean)), districts: await prisma.registration.findMany({ where: { districtRaw: { not: null } }, select: { districtRaw: true }, distinct: ["districtRaw"], take: 200 }).then((v) => v.map((x) => x.districtRaw).filter(Boolean)), assemblies: await prisma.registration.findMany({ where: { localAssemblyRaw: { not: null } }, select: { localAssemblyRaw: true }, distinct: ["localAssemblyRaw"], take: 200 }).then((v) => v.map((x) => x.localAssemblyRaw).filter(Boolean)) },
    });
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load verification" }, { status: 400 });
  }
}
