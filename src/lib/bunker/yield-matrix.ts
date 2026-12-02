// Pure Yield Intelligence Matrix: compares Tonstakers liquid staking (~13% APY)
// against $LOCKET direct GRAM reflections (3% of every transaction redistributed to holders).

export const LOCKET_CONTRACT = "EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq";
export const LOCKET_REFLECTION_TAX_RATE = 0.03; // 3% of each tx back to all holders in GRAM
export const TONSTAKERS_REFERENCE_APY = 13; // ~13% reference APY when live feed is unreachable

export type YieldSource = "live" | "reference" | "unavailable";

export interface LocketMarketSnapshot {
  contract: string;
  priceUsd: number;
  volume24hUsd: number;
  marketCapUsd: number;
  liquidityUsd: number;
  holdersCount: number | null;
  source: "live" | "unavailable";
}

export interface YieldMatrixSnapshot {
  updatedAt: number;
  gramPriceUsd: number;
  tonstakers: {
    name: string;
    address: string;
    liquidJetton: string | null;
    apyPct: number;
    source: "live" | "reference";
  };
  locket: LocketMarketSnapshot;
}

export interface YieldProjection {
  apyPct: number | null;
  dailyGram: number | null;
  monthlyGram: number | null;
  yearlyGram: number | null;
  dailyUsd: number | null;
  yearlyUsd: number | null;
}

export type YieldWinner = "locket" | "tonstakers" | "tie" | "tonstakers_only";

export interface YieldComparison {
  principalGram: number;
  principalUsd: number;
  tonstakers: YieldProjection & { apyPct: number; dailyGram: number; monthlyGram: number; yearlyGram: number; dailyUsd: number; yearlyUsd: number };
  locket: YieldProjection & {
    poolDailyReflectionsUsd: number;
    poolDailyReflectionsGram: number;
    holderSharePct: number | null;
    breakevenVolume24hUsd: number | null;
  };
  winner: YieldWinner;
  spreadPct: number | null;
}

/** Clamp user-supplied GRAM principal to a safe positive number (0 if invalid). */
export function sanitizePrincipalGram(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(raw, 100_000_000);
}

/**
 * Compare Tonstakers staking yield vs $LOCKET 3% GRAM holder reflections for a given GRAM principal.
 * Fail-closed: if live $LOCKET market cap or feed is unavailable, reflection APY stays null.
 */
export function computeYieldComparison(
  snapshot: YieldMatrixSnapshot,
  rawPrincipalGram: number,
): YieldComparison {
  const principalGram = sanitizePrincipalGram(rawPrincipalGram);
  const gramPrice = snapshot.gramPriceUsd > 0 && Number.isFinite(snapshot.gramPriceUsd) ? snapshot.gramPriceUsd : 0;
  const principalUsd = principalGram * gramPrice;

  const tsApy = Math.max(0, Number.isFinite(snapshot.tonstakers.apyPct) ? snapshot.tonstakers.apyPct : 0);
  const tsYearlyGram = principalGram * (tsApy / 100);
  const tsDailyGram = tsYearlyGram / 365;
  const tsMonthlyGram = tsDailyGram * 30;

  const poolDailyReflectionsUsd =
    snapshot.locket.source === "live" && snapshot.locket.volume24hUsd > 0
      ? snapshot.locket.volume24hUsd * LOCKET_REFLECTION_TAX_RATE
      : 0;
  const poolDailyReflectionsGram = gramPrice > 0 ? poolDailyReflectionsUsd / gramPrice : 0;

  const hasLiveLocketBasis =
    snapshot.locket.source === "live" &&
    snapshot.locket.marketCapUsd > 0 &&
    gramPrice > 0;

  let locketApyPct: number | null = null;
  let locketDailyGram: number | null = null;
  let locketMonthlyGram: number | null = null;
  let locketYearlyGram: number | null = null;
  let locketDailyUsd: number | null = null;
  let locketYearlyUsd: number | null = null;
  let holderSharePct: number | null = null;
  let breakevenVolume24hUsd: number | null = null;

  if (hasLiveLocketBasis) {
    // Annualized 3% reflection rate across total market cap is independent of position size:
    // (volume24hUsd * 0.03 * 365) / marketCapUsd * 100
    locketApyPct = ((poolDailyReflectionsUsd * 365) / snapshot.locket.marketCapUsd) * 100;
    const share = principalUsd / snapshot.locket.marketCapUsd;
    holderSharePct = share * 100;
    locketDailyUsd = poolDailyReflectionsUsd * share;
    locketYearlyUsd = locketDailyUsd * 365;
    locketDailyGram = locketDailyUsd / gramPrice;
    locketMonthlyGram = locketDailyGram * 30;
    locketYearlyGram = locketDailyGram * 365;
    breakevenVolume24hUsd =
      tsApy > 0 ? ((tsApy / 100) * snapshot.locket.marketCapUsd) / (365 * LOCKET_REFLECTION_TAX_RATE) : 0;
  }

  let winner: YieldWinner = "tonstakers_only";
  let spreadPct: number | null = null;
  if (locketApyPct !== null) {
    spreadPct = locketApyPct - tsApy;
    if (spreadPct > 0.05) winner = "locket";
    else if (spreadPct < -0.05) winner = "tonstakers";
    else winner = "tie";
  }

  return {
    principalGram,
    principalUsd,
    tonstakers: {
      apyPct: tsApy,
      dailyGram: tsDailyGram,
      monthlyGram: tsMonthlyGram,
      yearlyGram: tsYearlyGram,
      dailyUsd: tsDailyGram * gramPrice,
      yearlyUsd: tsYearlyGram * gramPrice,
    },
    locket: {
      apyPct: locketApyPct,
      dailyGram: locketDailyGram,
      monthlyGram: locketMonthlyGram,
      yearlyGram: locketYearlyGram,
      dailyUsd: locketDailyUsd,
      yearlyUsd: locketYearlyUsd,
      poolDailyReflectionsUsd,
      poolDailyReflectionsGram,
      holderSharePct,
      breakevenVolume24hUsd,
    },
    winner,
    spreadPct,
  };
}