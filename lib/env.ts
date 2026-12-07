import "dotenv/config";

export type AppEnv = {
  databaseUrl: string;
  nextAuthSecret: string;
  nextAuthUrl: string;
};

function buildDatabaseUrl(raw: Record<string, string | undefined>): string {
  const fromEnv = raw.DATABASE_URL?.trim();
  if (fromEnv) return fromEnv;

  const host = raw.DB_HOST?.trim();
  const user = raw.DB_USER?.trim();
  const password = raw.DB_PASSWORD ?? "";
  const name = raw.DB_NAME?.trim();
  const port = raw.DB_PORT?.trim() || "3306";

  if (!host || !user || !name) {
    throw new Error(
      "Database configuration missing: set DATABASE_URL or DB_HOST, DB_USER, DB_PASSWORD and DB_NAME in .env",
    );
  }

  return `mysql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${name}`;
}

export function parseEnv(raw: Record<string, string | undefined>): AppEnv {
  return {
    databaseUrl: buildDatabaseUrl(raw),
    nextAuthSecret: raw.NEXTAUTH_SECRET?.trim() || raw.SECRET_KEY?.trim() || "",
    nextAuthUrl: raw.NEXTAUTH_URL?.trim() || "http://localhost:3003",
  };
}

let cached: AppEnv | undefined;

export function getEnv(): AppEnv {
  if (!cached) cached = parseEnv(process.env);
  return cached;
}

export function getDatabaseUrl(): string {
  return getEnv().databaseUrl;
}
