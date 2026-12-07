import "dotenv/config";
import { assertDatabaseConnection, prisma } from "../lib/db";
import { safeLogError } from "../lib/safe-error";

assertDatabaseConnection()
  .then(async () => {
    console.log("Database connection OK");
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error("Database connection failed", safeLogError(error));
    await prisma.$disconnect();
    process.exit(1);
  });
