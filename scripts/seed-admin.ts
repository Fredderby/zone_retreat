import "dotenv/config";
import { prisma } from "../lib/db";
import { seedAdmin } from "../lib/users";
import { safeLogError } from "../lib/safe-error";

const args = process.argv.slice(2);
function flag(name: string): string | undefined {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : undefined;
}

process.env.SEED_ADMIN_EMAIL = flag("email") ?? process.env.SEED_ADMIN_EMAIL;
process.env.SEED_ADMIN_PASSWORD = flag("password") ?? process.env.SEED_ADMIN_PASSWORD;
process.env.SEED_ADMIN_NAME = flag("name") ?? process.env.SEED_ADMIN_NAME;

seedAdmin()
  .then(async () => {
    console.log("SUPER_ADMIN ready.");
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error("Seed admin failed", safeLogError(error));
    await prisma.$disconnect();
    process.exit(1);
  });
