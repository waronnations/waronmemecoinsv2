import { describe, it, expect, vi, afterEach } from "vitest";
import { FALLBACK_STAKING_POOLS, resetStakingPoolsCache, stakingPools } from "./pools.server";

describe("stakingPools fallback", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetStakingPoolsCache();
  });

  it("returns verified mainnet fallback providers with Tonstakers ~13% reference APY when TonAPI fails", async () => {
    resetStakingPoolsCache();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("rate limited", { status: 429 }));
    const pools = await stakingPools();
    expect(pools).toEqual(FALLBACK_STAKING_POOLS);
    expect(pools.length).toBeGreaterThanOrEqual(3);
    const ts = pools.find((p) => p.name === "Tonstakers");
    expect(ts?.apy).toBe(13);
    expect(ts?.apySource).toBe("reference");
    expect(pools.every((p) => p.tvl === "0" && p.fallback === true)).toBe(true);
  });
});