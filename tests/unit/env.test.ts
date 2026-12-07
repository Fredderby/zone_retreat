import { describe, expect, it } from "vitest";
import { parseEnv } from "../../lib/env";

describe("parseEnv", () => {
  it("builds a MySQL URL from DB_* variables and falls back to SECRET_KEY", () => {
    const env = parseEnv({
      DB_HOST: "host",
      DB_PORT: "19944",
      DB_USER: "admin",
      DB_PASSWORD: "pw",
      DB_NAME: "retreat",
      NEXTAUTH_URL: "http://localhost:3000",
      SECRET_KEY: "fallback-secret",
    });

    expect(env).toEqual({
      databaseUrl: "mysql://admin:pw@host:19944/retreat",
      nextAuthSecret: "fallback-secret",
      nextAuthUrl: "http://localhost:3000",
    });
    expect(env).not.toHaveProperty("DB_PASSWORD");
    expect(JSON.stringify(env)).not.toContain("DB_PASSWORD");
  });

  it("prefers DATABASE_URL and NEXTAUTH_SECRET when provided", () => {
    const env = parseEnv({
      DATABASE_URL: "mysql://u:p@db:3306/other",
      NEXTAUTH_SECRET: "explicit-secret",
      NEXTAUTH_URL: "http://localhost:3000",
      DB_HOST: "ignored",
      DB_PASSWORD: "ignored",
    });

    expect(env).toEqual({
      databaseUrl: "mysql://u:p@db:3306/other",
      nextAuthSecret: "explicit-secret",
      nextAuthUrl: "http://localhost:3000",
    });
  });
});
