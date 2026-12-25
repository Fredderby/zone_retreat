import { describe, expect, it } from "vitest";
import { parseOnsiteRegistrationEnabled } from "../../lib/onsite-registration";

describe("parseOnsiteRegistrationEnabled", () => {
  it("defaults to off and only treats JSON true / 'true' as enabled", () => {
    expect(parseOnsiteRegistrationEnabled(null)).toBe(false);
    expect(parseOnsiteRegistrationEnabled(undefined)).toBe(false);
    expect(parseOnsiteRegistrationEnabled("false")).toBe(false);
    expect(parseOnsiteRegistrationEnabled("true")).toBe(true);
    expect(parseOnsiteRegistrationEnabled('"true"')).toBe(false);
    expect(parseOnsiteRegistrationEnabled("1")).toBe(false);
    expect(parseOnsiteRegistrationEnabled('{"enabled":true}')).toBe(false);
  });
});
