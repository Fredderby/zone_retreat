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
    expect(isSameOriginRequest(request("http://internal:3000/api/registrations", { origin: "https://retreat.example.org", host: "internal", "x-forwarded-host": "retreat.example.org", "x-forwarded-proto": "https" }), "")).toBe(true);
  });

  it("accepts an explicitly trusted public origin", () => {
    expect(isSameOriginRequest(request("http://internal/api/registrations", { origin: "https://retreat.example.org", host: "internal" }), "https://retreat.example.org")).toBe(true);
  });

  it("rejects a cross-origin request", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "https://evil.example", host: "localhost:3000" }), "http://localhost:3000")).toBe(false);
  });

  it("rejects malformed origins", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "not-a-url", host: "localhost:3000" }), "")).toBe(false);
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "null", host: "localhost:3000" }), "")).toBe(false);
  });

  it("rejects matching hosts with a different protocol", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "https://localhost:3000", host: "localhost:3000" }), "")).toBe(false);
  });

  it("rejects a trusted hostname used as an attacker-controlled suffix", () => {
    expect(isSameOriginRequest(request("http://localhost:3000/api/registrations", { origin: "http://localhost:3000.evil.example", host: "localhost:3000" }), "http://localhost:3000")).toBe(false);
  });
});
