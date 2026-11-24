import { describe, it, expect } from "vitest";
import { activeCalls, callsByMaster } from "./active";

describe("active call selection", () => {
  const now = Date.parse("2026-11-23T13:00:00Z");
  const call = { tokenMaster: "token-a", status: "active", expiresAt: "2026-11-23T14:00:00Z", wardogCommitted: 10_000 };
  it("excludes settled and expired calls", () => {
    expect(activeCalls([call, { ...call, status: "hit" }, { ...call, expiresAt: "2026-11-23T13:00:00Z" }], now)).toEqual([call]);
  });
  it("matches token masters and chooses the highest commitment", () => {
    const high = { ...call, wardogCommitted: 20_000 };
    const selected = callsByMaster([high, call]);
    expect(selected.get("token-a")).toEqual(high);
    expect(selected.has("token-b")).toBe(false);
  });
});