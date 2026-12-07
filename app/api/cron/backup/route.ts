import { NextResponse } from "next/server";
import { runScheduledBackup } from "@/lib/backup/schedule";
import { safeLogError } from "@/lib/safe-error";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET; if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { await runScheduledBackup(); return NextResponse.json({ ok: true }); } catch (error) { console.error("SCHEDULED_BACKUP_FAILED", safeLogError(error)); return NextResponse.json({ error: "Scheduled backup failed. Check server logs." }, { status: 500 }); }
}

export async function GET(request: Request) { return POST(request); } // cron services that only send GET can call the secret-protected route
