import "dotenv/config";
import { defineConfig } from "prisma/config";
import { parseEnv } from "./lib/env";

let url = process.env.DATABASE_URL;
if (!url) {
  try {
    url = parseEnv(process.env).databaseUrl;
  } catch {
    url = undefined;
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: url ?? "mysql://user:password@localhost:3306/retreat",
  },
});
