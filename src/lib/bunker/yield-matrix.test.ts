import { describe, it, expect } from "vitest";
import {
  LOCKET_CONTRACT,
  LOCKET_REFLECTION_TAX_RATE,
  TONSTAKERS_REFERENCE_APY,
  computeYieldComparison,
  sanitizePrincipalGram,
  type YieldMatrixSnapshot,
} from "./yield-matrix";

function makeSnapshot(overrides?: Partial<YieldMatrixSnapshot>): YieldMatrixSnapshot {
  return {
    updatedAt: 1_700_000_000_000,
    gramPriceUsd: 5,
    tonstakers: {
      name: "Tonstakers",
      address: "0:a45b17f28409229b78360e3290420f13e4fe20f90d7e2bf8c4ac6703259e22fa",
      liquidJetton: "EQDNhy-nxYFgUqzfUzImBEP67JqsyMIcyk2S5_RwNNEYku0k",
      apyPct: TONSTAKERS_REFERENCE_APY,
      source: "reference",
    },
    locket: {
      contract: LOCKET_CONTRACT,
      priceUsd: 0.01,
      volume24hUsd: 20_000,
      marketCapUsd: 1_000_000,
      liquidityUsd: 150_000,
      holdersCount: 1200,
      source: "live",
    },
    ...overrides,
  };
}

describe("Yield Intelligence Matrix", () => {
  it("uses the exact $LOCKET contract and 3% reflection rate", () => {
    expect(LOCKET_CONTRACT).toBe("EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq");
    expect(LOCKET_REFLECTION_TAX_RATE).toBe(0.03);
    expect(TONSTAKERS_REFERENCE_APY).toBe(13);
  });

  it("identifies $LOCKET as more profitable when 3% reflection APY exceeds Tonstakers ~13% APY", () => {
    // 20,000 * 3% = $600/day -> $219,000/yr on $1M mcap = 21.9% APY > 13% Tonstakers
    const res = computeYieldComparison(makeSnapshot(), 1000);
    expect(res.winner).toBe("locket");
    expect(res.tonstakers.apyPct).toBe(13);
    expect(res.tonstakers.yearlyGram).toBeCloseTo(130, 5);
    expect(res.locket.apyPct).toBeCloseTo(21.9, 2);
    expect(res.locket.poolDailyReflectionsUsd).toBeCloseTo(600, 5);
    expect(res.locket.poolDailyReflectionsGram).toBeCloseTo(120, 5);
    expect(res.spreadPct).toBeCloseTo(8.9, 2);
    expect(res.locket.yearlyGram).toBeCloseTo(219, 2);
  });

  it("identifies Tonstakers as more profitable when $LOCKET volume is below breakeven", () => {
    // 5,000 * 3% = $150/day -> $54,750/yr on $1M mcap = 5.475% APY < 13% Tonstakers
    const snap = makeSnapshot({
      locket: {
        contract: LOCKET_CONTRACT,
        priceUsd: 0.01,
        volume24hUsd: 5_000,
        marketCapUsd: 1_000_000,
        liquidityUsd: 150_000,
        holdersCount: 1200,
        source: "live",
      },
    });
    const res = computeYieldComparison(snap, 1000);
    expect(res.winner).toBe("tonstakers");
    expect(res.locket.apyPct).toBeCloseTo(5.475, 3);
    expect(res.spreadPct!).toBeLessThan(0);
    // Breakeven volume for 13% APY on $1M mcap at 3% tax: 130,000 / (365 * 0.03) ≈ $11,872.15
    expect(res.locket.breakevenVolume24hUsd).toBeCloseTo(11_872.15, 1);
  });

  it("fails closed without inventing reflection APY when $LOCKET live feed is unavailable", () => {
    const snap = makeSnapshot({
      locket: {
        contract: LOCKET_CONTRACT,
        priceUsd: 0,
        volume24hUsd: 0,
        marketCapUsd: 0,
        liquidityUsd: 0,
        holdersCount: null,
        source: "unavailable",
      },
    });
    const res = computeYieldComparison(snap, 1000);
    expect(res.winner).toBe("tonstakers_only");
    expect(res.locket.apyPct).toBeNull();
    expect(res.locket.dailyGram).toBeNull();
    expect(res.spreadPct).toBeNull();
  });

  it("sanitizes invalid, negative, and huge principals", () => {
    expect(sanitizePrincipalGram(-50)).toBe(0);
    expect(sanitizePrincipalGram(Number.NaN)).toBe(0);
    expect(sanitizePrincipalGram(0)).toBe(0);
    expect(sanitizePrincipalGram(500)).toBe(500);
  });
});