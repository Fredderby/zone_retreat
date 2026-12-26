import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../../lib/db";
import { listRegistrations, listRegistrationsForExport, registrationWhere } from "../../lib/registration-query";

describe("registration query filters", () => {
  it("searches name, contact and email case-insensitively", async () => {
    const byName = await listRegistrations({ q: "ADRIANA KODUAH", pageSize: 50 });
    expect(byName.rows.some((r) => String(r.fullNameRaw).match(/Adriana Koduah Gaewu/i))).toBe(true);

    const byContact = await listRegistrations({ q: "0549 175 181", pageSize: 50 });
    expect(byContact.rows.filter((r) => r.normalizedPhone === "0549175181").length).toBeGreaterThanOrEqual(1);

    const byEmail = await listRegistrations({ q: "adrianakoduah@gmail.com", pageSize: 50 });
    expect(byEmail.rows.some((r) => r.email === "adrianakoduah@gmail.com")).toBe(true);
  });

  it("narrows every supported filter and retains matching fields", async () => {
    expect((await listRegistrations({ gender: "MALE", pageSize: 5 })).rows.every((r) => r.gender === "MALE")).toBe(true);
    expect((await listRegistrations({ gender: "FEMALE", pageSize: 5 })).rows.every((r) => r.gender === "FEMALE")).toBe(true);
    expect((await listRegistrations({ verified: "verified", pageSize: 5 })).rows.every((r) => r.verificationStatus === "VERIFIED")).toBe(true);
    expect((await listRegistrations({ verified: "unverified", pageSize: 5 })).rows.every((r) => r.verificationStatus === "UNVERIFIED")).toBe(true);
    expect((await listRegistrations({ churchStatus: "CHURCH_WORKER", pageSize: 5 })).rows.every((r) => r.churchStatus === "CHURCH_WORKER")).toBe(true);
    expect(registrationWhere({ ageGroup: "41-60 years" }).ageGroup).toEqual({ equals: "41-60 years" });
    expect(registrationWhere({ region: "Abeka Lapaz" }).normalizedRegionGroup).toBe("abeka lapaz");
    expect(registrationWhere({ district: "Capital Hill" }).normalizedDistrict).toBe("capital hill");
    expect(registrationWhere({ assembly: "Capital hill" }).normalizedLocalAssembly).toBe("capital hill");
  });

  it("filters by category and membership status defined as every role except Non-Member", async () => {
    const nonMembers = await listRegistrations({ membership: "NON_MEMBER", pageSize: 200 });
    expect(nonMembers.total).toBeGreaterThan(0);
    expect(nonMembers.rows.every((r) => /^non[\s_-]*member$/i.test(String(r.departmentUnit ?? "")))).toBe(true);

    const members = await listRegistrations({ membership: "MEMBER", pageSize: 50 });
    expect(members.total).toBeGreaterThan(0);
    expect(members.rows.every((r) => !/^non[\s_-]*member$/i.test(String(r.departmentUnit ?? "")))).toBe(true);

    const category = await listRegistrations({ category: "Youth", pageSize: 20 });
    expect(category.total).toBeGreaterThan(0);
    expect(category.rows.every((r) => r.churchStatusRaw === "Youth")).toBe(true);
  });

  it("sorts by registrationCode descending", async () => {
    const result = await listRegistrations({ sort: "registrationCode", order: "desc", pageSize: 20 });
    const codes = result.rows.map((r) => String(r.registrationCode ?? ""));
    expect(codes).toEqual([...codes].sort().reverse());
  });

  it("server-paginates with accurate totals", async () => {
    const pageOne = await listRegistrations({ page: 1, pageSize: 10 });
    const pageTwo = await listRegistrations({ page: 2, pageSize: 10 });
    expect(pageOne.total).toBe(pageTwo.total);
    expect(pageOne.rows.length).toBeLessThanOrEqual(10);
    if (pageOne.total >= 11) {
      expect(pageTwo.rows.length).toBeGreaterThan(0);
      expect(pageTwo.rows[0]?.id).not.toBe(pageOne.rows[0]?.id);
    }
  });

  it("exports only matching filtered rows", async () => {
    const params = { q: "0549175181", page: 1, pageSize: 10 };
    const rows = await listRegistrationsForExport(params);
    expect(rows.length).toBeGreaterThanOrEqual(1);
    expect(rows.every((r) => r.normalizedPhone === "0549175181")).toBe(true);
  });
});

afterAll(async () => { await prisma.$disconnect(); });
