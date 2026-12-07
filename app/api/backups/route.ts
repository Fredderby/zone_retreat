import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createBackup, listBackups } from "@/lib/backup/storage";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import type { BackupRecord } from "@/generated/prisma/client";

function publicBackup(record: BackupRecord, administrator?: string | null) { const { path: _path, notes: _notes, ...safe } = record; void _path; void _notes; return { ...safe, administrator: administrator ?? null }; }
async function withAdmins(records: BackupRecord[]) { const ids = [...new Set(records.map((r) => r.createdById))]; const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, email: true } }) : []; const map = new Map(users.map((u) => [u.id, u.name || u.email])); return records.map((r) => publicBackup(r, map.get(r.createdById))); }

export async function GET() { try { await requirePermission("backups:read"); return NextResponse.json(await withAdmins(await listBackups())); } catch (error) { if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 }); return NextResponse.json({ error: "Could not list backups" }, { status: 500 }); } }
export async function POST() { try { const actor = await requirePermission("backups:write"); const record = await createBackup("MANUAL", actor.id); return NextResponse.json(publicBackup(record, actor.name), { status: 201 }); } catch (error) { if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 }); return NextResponse.json({ error: "Backup failed. No protected backup paths are exposed. Check server logs." }, { status: 500 }); } }
