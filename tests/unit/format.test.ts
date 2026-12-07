import { describe, expect, it } from "vitest";
import { formatUtcDateTime } from "../../lib/format";

describe("formatUtcDateTime", () => {
  it("renders identical server/client UTC text", () => { expect(formatUtcDateTime("2026-12-07T01:57:00.000Z")).toBe("07 Dec 2026, 01:57"); });
  it("normalizes offset timestamps to UTC", () => { expect(formatUtcDateTime("2026-12-07T06:57:00+05:00")).toBe("07 Dec 2026, 01:57"); });
  it("returns a stable placeholder for missing/invalid values", () => { expect(formatUtcDateTime(null)).toBe("—"); expect(formatUtcDateTime("not-a-date")).toBe("—"); });
});
