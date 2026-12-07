import { describe, expect, it } from "vitest";
import { isSameOriginRequest } from "../../lib/request-origin";

function request(url: string, headers: Record<string, string> = {}) { return { url, headers: new Headers(headers) }; }

describe("isSameOriginRequest", () => {
  it("accepts requests without an Origin header", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations"), "")).toBe(true);
  });

  it("accepts actual Host matching when request URL has a different localhost alias", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "http://127.0.0.1:3000", host: "127.0.0.1:3000" }), "")).toBe(true);
  });

  it("accepts a trusted forwarded host + protocol", () => {
    expect(isSameOriginRequest(request("http://internal:3000/api/registrations", { origin: "https://retreat.example.org", host: "internal", "x-forwarded-host": "retreat.example.org", "x-forwarded-proto": "https" }), "", true)).toBe(true);
  });

  it("ignores forwarded headers unless proxy trust is enabled", () => {
    const req = request("http://internal:3000/api/registrations", { origin: "https://evil.example", host: "internal", "x-forwarded-host": "evil.example", "x-forwarded-proto": "https" });
    expect(isSameOriginRequest(req, "", false)).toBe(false); expect(isSameOriginRequest(req, "", true)).toBe(true);
  });

  it("accepts an explicitly trusted public origin", () => {
    expect(isSameOriginRequest(request("http://internal/api/registrations", { origin: "https://retreat.example.org", host: "internal" }), "https://retreat.example.org")).toBe(true);
  });

  it("rejects a cross-origin request", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "https://evil.example", host: "localhost:3000" }), "http://localhost:3000")).toBe(false);
  });

  it("rejects malformed + serialized-origin violations on present Origin headers", () => {
    for (const origin of ["", " ", "not-a-url", "null", "NULL", "javascript:alert(1)", "ftp://localhost:3000", "http://localhost:3000/", "http://localhost:3000/foo", "http://localhost:3000?x=1", "http://localhost:3000#x", "http://user@localhost:3000", "http://user:pass@localhost:3000", "http://localhost:3000,http://evil.example", "http://localhost:3000 http://evil.example", "HTTP://LOCALHOST:3000", "http://LOCALHOST:3000", "http://localhost:3000."]) expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin, host: "localhost:3000" }), ""), origin).toBe(false);
  });

  it("rejects matching hosts with a different protocol", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "https://localhost:3000", host: "localhost:3000" }), "")).toBe(false);
  });

  it("rejects a trusted hostname used as an attacker-controlled suffix", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "http://localhost:3000.evil.example", host: "localhost:3000" }), "http://localhost:3000")).toBe(false);
  });
});
