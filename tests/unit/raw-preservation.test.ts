import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { FIELD_KEYS, type FieldKey } from "../../lib/normalize";
import { buildRegistration } from "../../lib/import/commit";
import { registrationEditSchema, registrationToRaw } from "../../lib/validation/registration";

const blank = Object.fromEntries(FIELD_KEYS.map((key) => [key, ""])) as Record<FieldKey, string>;

describe("raw original preservation", () => {
  it("stores every original raw answer verbatim in addition to derived matching", () => {
    const raw: Record<FieldKey, string> = { ...blank,
      timestamp: "  timestamp  ", email: "alice@example.com", fullName: "  Alice  ", gender: " Female ", ageGroup: " 41–60 years ", contactNumber: " 0549 175 181 ", whatsappNumber: " 0549 175 181 ", residentialArea: " Town ", localAssembly: " Assembly ", district: " District ", regionGroup: " Region ", departmentUnit: " Department ", churchStatus: " Pastor ", intention: " YES ", attendanceMode: " FULL ", partialAttendanceDays: " Friday ", hasDependants: " NO ", dependantsCount: "0", allergies: " N/A ", allergensSpecified: " ", avoidances: " No ", accommodation: " N/A ", accommodationDetails: "", assistance: "UNKNOWN", assistanceDetails: " No ",
    };
    const built = buildRegistration(raw, 0, `test-${randomUUID()}`, `test-${randomUUID()}`);
    expect(built.submittedAtRaw).toBe(raw.timestamp); expect(built.email).toBe(raw.email); expect(built.fullNameRaw).toBe(raw.fullName); expect(built.genderRaw).toBe(raw.gender); expect(built.ageGroupRaw).toBe(raw.ageGroup); expect(built.contactRaw).toBe(raw.contactNumber); expect(built.whatsappRaw).toBe(raw.whatsappNumber); expect(built.residentialArea).toBe(raw.residentialArea); expect(built.localAssemblyRaw).toBe(raw.localAssembly); expect(built.districtRaw).toBe(raw.district); expect(built.regionGroupRaw).toBe(raw.regionGroup); expect(built.departmentUnit).toBe(raw.departmentUnit); expect(built.churchStatusRaw).toBe(raw.churchStatus); expect(built.intentionRaw).toBe(raw.intention); expect(built.attendanceModeRaw).toBe(raw.attendanceMode); expect(built.partialAttendanceDays).toBe(raw.partialAttendanceDays); expect(built.hasDependantsRaw).toBe(raw.hasDependants); expect(built.allergiesRaw).toBe(raw.allergies); expect(built.allergensSpecified).toBe(raw.allergensSpecified); expect(built.avoidancesRaw).toBe(raw.avoidances); expect(built.avoidancesSpecified).toBe(raw.avoidances); expect(built.accommodationRaw).toBe(raw.accommodation); expect(built.accommodationDetails).toBe(raw.accommodationDetails); expect(built.assistanceRaw).toBe(raw.assistance); expect(built.assistanceDetails).toBe(raw.assistanceDetails); expect(built.accommodationDetails).toBe("");
  });

  it("keeps blank raw values blank + No / N/A / UNKNOWN distinct", () => { const built = buildRegistration({ ...blank, fullName: "Alice", allergies: "No", avoidances: "N/A", accommodation: "", assistance: "UNKNOWN" }, 0, "b", "a"); expect(built.allergiesRaw).toBe("No"); expect(built.avoidancesRaw).toBe("N/A"); expect(built.accommodationRaw).toBe(""); expect(built.assistanceRaw).toBe("UNKNOWN"); });
  it("schema validation checks full name without trimming original output", () => { expect(registrationEditSchema.parse({ fullName: "  Alice  " }).fullName).toBe("  Alice  "); });
});

describe("registrationToRaw lossless raw projection", () => {
  it("never injects derived values for missing raw answers", () => {
    const raw = registrationToRaw({ fullNameRaw: "  Alice  ", contactRaw: " raw contact ", contactNormalized: "x", genderRaw: null, gender: "FEMALE", churchStatusRaw: null, churchStatus: "UNKNOWN", intentionRaw: null, intention: "UNKNOWN", attendanceModeRaw: null, attendanceMode: "UNKNOWN", hasDependantsRaw: null, hasDependants: "UNKNOWN", allergiesRaw: null, allergiesStatus: "UNKNOWN", avoidancesRaw: null, avoidanceStatus: "UNKNOWN", accommodationRaw: null, accommodationStatus: "UNKNOWN", assistanceRaw: null, assistanceStatus: "UNKNOWN", localAssemblyRaw: null, normalizedLocalAssembly: "x", districtRaw: null, normalizedDistrict: "x", regionGroupRaw: null, normalizedRegionGroup: "x" });
    expect(raw.fullName).toBe("  Alice  "); expect(raw.contactNumber).toBe(" raw contact "); expect(raw.gender).toBe(""); expect(raw.churchStatus).toBe(""); expect(raw.intention).toBe(""); expect(raw.attendanceMode).toBe(""); expect(raw.hasDependants).toBe(""); expect(raw.allergies).toBe(""); expect(raw.avoidances).toBe(""); expect(raw.accommodation).toBe(""); expect(raw.assistance).toBe(""); expect(raw.localAssembly).toBe(""); expect(raw.district).toBe(""); expect(raw.regionGroup).toBe("");
  });
});
