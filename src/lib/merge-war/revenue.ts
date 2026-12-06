// Integer minor-unit policy only. This is NOT a financial executor or a revenue ledger.
export type RevenueSource = "swap" | "pack" | "boost" | "war_tax" | "stars" | "sponsor";
export const SWAP_FEE_BPS = 300;
export const MIN_CLAIM_USD_CENTS = 100n;
export const LOCKET_CLAIM_BONUS_BPS = 1000;
export const REVENUE_SPLITS = {
  swap: { locket: 5000, holders: 5000, victory: 0, operations: 0, reserve: 0, army: 0 },
  game: { locket: 2000, holders: 0, victory: 4000, operations: 2500, reserve: 1500, army: 0 },
  sponsor: { locket: 1500, holders: 0, victory: 0, operations: 0, reserve: 0, army: 8500 },
} as const;
export function splitRevenue(source: RevenueSource, settledRevenue: bigint) {
  if (settledRevenue < 0n) throw new Error("Revenue cannot be negative");
  const policy = source === "swap" ? REVENUE_SPLITS.swap : source === "sponsor" ? REVENUE_SPLITS.sponsor : REVENUE_SPLITS.game;
  const out = { locket: 0n, holders: 0n, victory: 0n, operations: 0n, reserve: 0n, army: 0n };
  let remaining = settledRevenue;
  const keys = (Object.keys(policy) as (keyof typeof out)[]).filter(k => policy[k] > 0);
  keys.forEach((k,i) => { const amount = i === keys.length - 1 ? remaining : settledRevenue * BigInt(policy[k]) / 10000n; out[k] = amount; remaining -= amount; });
  return out;
}
export function swapFee(settledInput: bigint) { if (settledInput < 0n) throw new Error("Invalid amount"); return settledInput * 300n / 10000n; }
export function packMargin(paid: bigint, deliveredValue: bigint) {
  if (paid < 0n || deliveredValue < 0n) throw new Error("Invalid pack value");
  // Guaranteed value >= paid means there is no allocatable margin from the ticket itself.
  return paid > deliveredValue ? paid - deliveredValue : 0n;
}
export function guaranteedPackEligible(paid: bigint, deliveredValue: bigint, fundedInventory: boolean) { return paid > 0n && deliveredValue >= paid && fundedInventory; }
export function epochShare(holdingAtSnapshot: bigint, totalSnapshotHoldings: bigint, fundedRewards: bigint) {
  if (holdingAtSnapshot < 0n || totalSnapshotHoldings < holdingAtSnapshot || fundedRewards < 0n) throw new Error("Invalid snapshot");
  return totalSnapshotHoldings === 0n ? 0n : fundedRewards * holdingAtSnapshot / totalSnapshotHoldings;
}
export function claimValue(earned: bigint, locket: boolean, fundedBonus: bigint) {
  if (earned < 0n || fundedBonus < 0n) throw new Error("Invalid claim");
  const bonus = locket ? earned * 1000n / 10000n : 0n;
  if (bonus > fundedBonus) throw new Error("LOCKET bonus not funded");
  return earned + bonus;
}
export function victoryShares(chest: bigint, soldiers: { wallet: string; score: number; verified: boolean; active: boolean }[], perWalletCap: bigint) {
  if (chest < 0n || perWalletCap < 0n) throw new Error("Invalid chest");
  const unique = new Map<string, number>();
  for (const s of soldiers) if (s.verified && s.active && Number.isSafeInteger(s.score) && s.score > 0) unique.set(s.wallet, Math.max(unique.get(s.wallet) ?? 0, s.score));
  const total = [...unique.values()].reduce((a,b) => a + b, 0);
  return [...unique].map(([wallet, score]) => { const share = total > 0 ? chest * BigInt(score) / BigInt(total) : 0n; return { wallet, amount: share > perWalletCap ? perWalletCap : share }; });
}

export function meetsClaimMinimum(earnedUsdCents: bigint) { return earnedUsdCents >= MIN_CLAIM_USD_CENTS; }
