import "dotenv/config";
import cron from "node-cron";
import { scheduledBackupDue, runScheduledBackup } from "../lib/backup/schedule";
import { prisma } from "../lib/db";

let lastFiredHour = "";

cron.schedule("0 * * * *", async () => {
  const now = new Date(); const hourKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}`; if (lastFiredHour === hourKey) return;
  if (await scheduledBackupDue(now)) { lastFiredHour = hourKey; await runScheduledBackup(); }
});

console.log("Retreat backup scheduler running. Daily hour + enablement are read from AppSetting."); 
process.on("SIGINT", async () => { await prisma.$disconnect(); process.exit(0); }); 
