type OriginRequest = { url: string; headers: Headers };

function firstForwarded(value: string | null): string | null {
  return value?.split(",")[0]?.trim() || null;
}

export function isSameOriginRequest(request: OriginRequest, trustedOrigin: string = process.env.NEXTAUTH_URL ?? "", trustProxy: boolean = process.env.TRUST_PROXY === "true"): boolean {
  const rawOrigin = request.headers.get("origin");
  if (rawOrigin === null) return true; // no Origin: retain NextAuth CSRF + secure SameSite + server auth checks
  if (rawOrigin === "" || !rawOrigin.trim()) return false;

  const serializedOrigin = rawOrigin.trim();
  let origin: URL; let requestUrl: URL;
  try { origin = new URL(serializedOrigin); } catch { return false; }
  try { requestUrl = new URL(request.url); } catch { return false; }

  if (origin.protocol !== "http:" && origin.protocol !== "https:") return false;
  if (origin.origin !== serializedOrigin) return false;
  if (origin.username !== "" || origin.password !== "") return false;
  if (origin.pathname !== "/") return false;
  if (origin.search !== "" || origin.hash !== "") return false;

  const allowedOrigins = new Set<string>([requestUrl.origin]);
  const forwardedProto = trustProxy ? firstForwarded(request.headers.get("x-forwarded-proto")) : null;
  const forwardedHost = trustProxy ? firstForwarded(request.headers.get("x-forwarded-host")) : null;
  const protocol = forwardedProto ?? requestUrl.protocol.replace(/:$/, "");
  const host = forwardedHost ?? request.headers.get("host")?.trim() ?? requestUrl.host;

  try { allowedOrigins.add(new URL(`${protocol}://${host}`).origin); } catch { /* request can still match another origin */ }
  if (trustedOrigin.trim()) { try { allowedOrigins.add(new URL(trustedOrigin).origin); } catch { /* invalid optional trusted origin adds no allowance */ } }

  return allowedOrigins.has(origin.origin);
}
