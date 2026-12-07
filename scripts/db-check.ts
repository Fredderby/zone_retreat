import "dotenv/config";
import { assertDatabaseConnection, prisma } from "../lib/db";

assertDatabaseConnection()
  .then(async () => {
    console.log("Database connection OK");
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    await prisma.$disconnect();
    process.exit(1);
  });
