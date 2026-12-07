import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { invalidateFor, queryKeys } from "../../lib/query/keys";

describe("invalidateFor", () => {
  it("invalidates registration + derived views + audit on edit", async () => { const qc = new QueryClient(); const spy = vi.spyOn(qc, "invalidateQueries"); await invalidateFor("edit", qc); const keys = spy.mock.calls.map(([arg]) => arg?.queryKey); expect(keys).toContainEqual(queryKeys.registrations); expect(keys).toContainEqual(queryKeys.dashboard); expect(keys).toContainEqual(queryKeys.analytics); expect(keys).toContainEqual(queryKeys.verification); expect(keys).toContainEqual(queryKeys.diet); expect(keys).toContainEqual(queryKeys.audit); });
  it("invalidates verification totals without reloading", async () => { const qc = new QueryClient(); const spy = vi.spyOn(qc, "invalidateQueries"); await invalidateFor("verify", qc); expect(spy.mock.calls.map(([arg]) => arg?.queryKey)).toContainEqual(queryKeys.dashboard); });
});
