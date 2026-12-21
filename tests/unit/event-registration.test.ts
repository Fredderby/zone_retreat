import { describe, expect, it } from "vitest";
import { EVENT_AGE_GROUPS, EVENT_CATEGORIES, EVENT_GROUPS, EVENT_ROLE_STATUSES, eventRegistrationSchema, eventRegistrationToRaw, isEventPointRegistrationOpen } from "../../lib/event-registration";
import { FIELD_KEYS } from "../../lib/normalize";

const valid = { fullName: "Ama Mensah", contact: "0244000000", attendeeOnSite: false, gender: "FEMALE", group: "Ablekuma", ageGroup: "18–25 years", roleStatus: "Member", category: "Adult" };

describe("event registration", () => {
  it("accepts only the requested fields with valid choices", () => {
    expect(eventRegistrationSchema.parse(valid)).toEqual(valid);
    expect(eventRegistrationSchema.safeParse({ ...valid, gender: "OTHER" }).success).toBe(false);
    expect(eventRegistrationSchema.safeParse({ ...valid, fullName: " " }).success).toBe(false);
    expect(eventRegistrationSchema.safeParse({ ...valid, contact: "" }).success).toBe(false);
    expect(eventRegistrationSchema.safeParse({ ...valid, group: "Unknown group" }).success).toBe(false);
  });

  it("does not require a contact number for children below 12 years", () => {
    const child = { ...valid, ageGroup: "Below 12 years", contact: "" };
    const parsed = eventRegistrationSchema.parse(child);
    expect(parsed.contact).toBe("");
    expect(eventRegistrationToRaw(parsed).contactNumber).toBe("");
    expect(eventRegistrationSchema.safeParse({ ...child, ageGroup: "12–17 years" }).success).toBe(false);
    expect(eventRegistrationSchema.safeParse({ ...child, ageGroup: "Below 12 years", contact: "0244000000" }).success).toBe(true);
  });

  it("opens event-point registration from 20 December 2026", () => {
    expect(isEventPointRegistrationOpen(new Date(2026, 11, 19, 23, 59, 59))).toBe(false);
    expect(isEventPointRegistrationOpen(new Date(2026, 11, 20, 0, 0, 0))).toBe(true);
    expect(isEventPointRegistrationOpen(new Date(2026, 11, 20, 12, 0, 0))).toBe(true);
    expect(isEventPointRegistrationOpen(new Date(2026, 11, 21))).toBe(true);
    expect(isEventPointRegistrationOpen(new Date(2027, 0, 1))).toBe(true);
    expect(isEventPointRegistrationOpen(new Date(2025, 11, 20))).toBe(false);
  });

  it("provides the exact event-point option lists", () => {
    expect(EVENT_GROUPS).toEqual(["Abeka-Lapaz", "Ablekuma", "Accra New Town", "Adabraka", "Dansoman", "Odorkor", "Laterbiokorshie", "Anyaa", "Burma Camp", "Labone"]);
    expect(EVENT_AGE_GROUPS).toEqual(["Below 12 years", "12–17 years", "18–25 years", "26–40 years", "41–60 years", "Above 60 years"]);
    expect(EVENT_ROLE_STATUSES).toEqual(["Choristor", "Member", "Pastor", "House Fellowship Teacher", "Kitchen Support", "Administrative Support", "PA Support", "Leader", "Women Leader", "Women Coordinator", "Usher", "Children Ministry", "Welfare", "Youth Ministry", "Interpreter", "Non-Member"]);
    expect(EVENT_CATEGORIES).toEqual(["Adult", "Youth", "Children", "Campus", "YPF"]);
  });

  it("maps event answers onto registration fields and leaves all other source fields empty", () => {
    const raw = eventRegistrationToRaw(eventRegistrationSchema.parse(valid));
    expect(raw.fullName).toBe("Ama Mensah");
    expect(raw.contactNumber).toBe("0244000000");
    expect(raw.gender).toBe("Female");
    expect(raw.regionGroup).toBe("Ablekuma");
    expect(raw.ageGroup).toBe("18–25 years");
    expect(raw.departmentUnit).toBe("Member");
    expect(raw.churchStatus).toBe("Adult");
    expect(FIELD_KEYS.filter((key) => raw[key]).sort()).toEqual(["ageGroup", "churchStatus", "contactNumber", "departmentUnit", "fullName", "gender", "regionGroup"].sort());
  });
});
