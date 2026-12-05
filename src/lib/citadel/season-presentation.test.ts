import { describe, expect, it } from "vitest";
import { confirmedSpoilsDelta, countdownLabel, isConfirmedPayout, type CitadelSeasonEvidence } from "./season-presentation";

const season: CitadelSeasonEvidence = { seasonId: "s1", vaultUsdt: 1000, projectedUsdt: 10, battlesWon: 1, battleScore: 12, multiplier: 1, endsAt: 100000, observedAt: 1, source: "verified" };

describe("season reward evidence", () => {
  it("shows +X only for a verified win increasing the same season share", () => {
    expect(confirmedSpoilsDelta(season, { ...season, observedAt: 2, battlesWon: 2, projectedUsdt: 12.5 })).toBe(2.5);
    expect(confirmedSpoilsDelta(season, { ...season, observedAt: 2, projectedUsdt: 12.5 })).toBe(0);
    expect(confirmedSpoilsDelta(season, { ...season, observedAt: 2, battlesWon: 2, projectedUsdt: 9 })).toBe(0);
  });
  it("never celebrates first load, a stale update, or a new season", () => {
    expect(confirmedSpoilsDelta(null, season)).toBe(0);
    expect(confirmedSpoilsDelta(season, { ...season, battlesWon: 2, projectedUsdt: 15 })).toBe(0);
    expect(confirmedSpoilsDelta(season, { ...season, seasonId: "s2", observedAt: 2, battlesWon: 2, projectedUsdt: 15 })).toBe(0);
  });
  it("requires a positive paid amount and transaction evidence for Apocalypse reveal", () => {
    expect(isConfirmedPayout({ seasonId: "s1", amountUsdt: 25, status: "paid", transactionHash: "confirmed-tx" })).toBe(true);
    expect(isConfirmedPayout({ seasonId: "s1", amountUsdt: 25, status: "pending", transactionHash: "confirmed-tx" })).toBe(false);
    expect(isConfirmedPayout({ seasonId: "s1", amountUsdt: 25, status: "paid", transactionHash: null })).toBe(false);
    expect(isConfirmedPayout({ seasonId: "s1", amountUsdt: 0, status: "paid", transactionHash: "confirmed-tx" })).toBe(false);
  });
  it("does not invent a deadline or imply that countdown expiry means paid", () => {
    expect(countdownLabel(null, 0)).toBe("Schedule pending");
    expect(countdownLabel(1000, 1000)).toBe("Awaiting settlement");
    expect(countdownLabel(90061000, 0)).toBe("1d 01:01:01");
  });
});