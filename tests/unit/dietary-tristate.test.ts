import { describe, expect, it } from "vitest";
import { FIELD_KEYS, type FieldKey } from "../../lib/normalize";
import { buildRegistration } from "../../lib/import/commit";

const blank = Object.fromEntries(FIELD_KEYS.map((key) => [key, ""])) as Record<FieldKey, string>;
function allergyStatus(value: string, details = "") { return buildRegistration({ ...blank, fullName: "Test Person", allergies: value, allergensSpecified: details }, 0, "test", "test").allergiesStatus; }

describe("dietary explicit no vs unknown vs reported", () => {
  it("keeps blank + N/A + not applicable + not answered UNKNOWN", () => { for (const value of ["", " ", "N/A", "n/a", "not applicable", "not answered", "unknown"]) expect(allergyStatus(value)).toBe("UNKNOWN"); });
  it("marks only explicit no / no known requirements NONE_REPORTED", () => { for (const value of ["No", "no", "no known allergies", "no food allergies", "no special requirements", "nothing"]) expect(allergyStatus(value)).toBe("NONE_REPORTED"); });
  it("marks actual reported allergies REPORTED", () => { expect(allergyStatus("Yes", "MAGGI")).toBe("REPORTED"); expect(allergyStatus("MAGGI")).toBe("REPORTED"); });
  it("does not infer No from blank + no details wording", () => { expect(allergyStatus("", "No")).toBe("UNKNOWN"); expect(allergyStatus("", "N/A")).toBe("UNKNOWN"); });
});
