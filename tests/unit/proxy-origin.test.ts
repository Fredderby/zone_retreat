import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../lib/auth", () => ({ auth: (handler: unknown) => handler }));

import proxy from "../../proxy";

type ProxyHandler = (req: NextRequest & { auth: null }) => Response | Promise<Response>;
const call = proxy as unknown as ProxyHandler;
async function invoke(pathname: string, origin?: string, method = "POST") { const headers = new Headers(); if (origin !== undefined) headers.set("origin", origin); const req = new NextRequest(`http://localhost:3000${pathname}`, { method, headers }); req.headers.set("host", "localhost:3000"); return call(Object.assign(req, { auth: null })); }

describe("proxy origin checks + public-route matching", () => {
  it("rejects cross-origin custom reset-password before route + keeps it public when same-origin", async () => { expect((await invoke("/api/auth/reset-password", "https://evil.example")).status).toBe(403); expect((await invoke("/api/auth/reset-password", "http://localhost:3000")).status).toBe(200); expect((await invoke("/api/auth/reset-password")).status).toBe(200); expect((await invoke("/api/auth/reset-password", "not-a-url")).status).toBe(403); });
  it("leaves NextAuth + secret CRON origin policy separate + retains same-origin API checks", async () => { expect((await invoke("/api/auth/callback/credentials", "https://auth.example")).status).toBe(200); expect((await invoke("/api/cron/backup", "https://cron.example")).status).toBe(200); expect((await invoke("/api/registrations", "https://evil.example")).status).toBe(403); expect((await invoke("/api/registrations", "http://localhost:3000")).status).toBe(401); });
});
