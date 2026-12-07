type OriginRequest = { url: string; headers: Headers };

function firstForwarded(value: string | null): string | null {
  return value?.split(",")[0]?.trim() || null;
}

export function isSameOriginRequest(request: OriginRequest, trustedOrigin: string = process.env.NEXTAUTH_URL ?? ""): boolean {
  const rawOrigin = request.headers.get("origin");
  if (rawOrigin === null || rawOrigin === "") return true;
  if (!rawOrigin.trim()) return false;

  let origin: URL;
  let requestUrl: URL;
  try { origin = new URL(rawOrigin); } catch { return false; }
  try { requestUrl = new URL(request.url); } catch { return false; }
  if (origin.protocol !== "http:" && origin.protocol !== "https:") return false;

  const allowedOrigins = new Set<string>([requestUrl.origin]);
  const forwardedProto = firstForwarded(request.headers.get("x-forwarded-proto"));
  const forwardedHost = firstForwarded(request.headers.get("x-forwarded-host"));
  const protocol = forwardedProto ?? requestUrl.protocol.replace(/:$/, "");
  const host = forwardedHost ?? request.headers.get("host")?.trim() ?? requestUrl.host;

  try { allowedOrigins.add(new URL(`${protocol}://${host}`).origin); } catch { /* request can still match another origin */ }
  if (trustedOrigin.trim()) {
    try { allowedOrigins.add(new URL(trustedOrigin).origin); } catch { /* invalid optional trusted origin adds no allowance */ }
  }

  return allowedOrigins.has(origin.origin);
}
