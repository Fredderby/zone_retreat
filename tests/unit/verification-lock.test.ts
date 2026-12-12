import { describe, expect, it } from "vitest";
import { parseVerificationLocked } from "../../lib/verification-lock";

describe("parseVerificationLocked", () => {
  it("defaults to unlocked and only treats JSON true / 'true' as locked", () => {
    expect(parseVerificationLocked(null)).toBe(false);
    expect(parseVerificationLocked(undefined)).toBe(false);
    expect(parseVerificationLocked("false")).toBe(false);
    expect(parseVerificationLocked("true")).toBe(true);
    expect(parseVerificationLocked('"true"')).toBe(false);
    expect(parseVerificationLocked("1")).toBe(false);
    expect(parseVerificationLocked('{"locked":true}')).toBe(false);
  });
});
