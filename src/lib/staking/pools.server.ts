// Live staking pools from TonAPI (Tonstakers, Whales, Tonkeeper queues, TF nominators). 10-minute cache.
import { isPoolKind, type PoolKind } from "./staking";

export type StakingPool = {
  address: string;
  name: string;
  kind: PoolKind;
  apy: number;
  minStake: string;
  tvl: string;
  liquidJetton: string | null;
  fallback?: boolean;
  apySource?: "live" | "reference";
};
let cache: { at: number; pools: StakingPool[] } | null = null;

/** Verified TON mainnet staking providers used when live TonAPI is unreachable. Tonstakers carries its ~13% reference APY label. */
export const FALLBACK_STAKING_POOLS: StakingPool[] = [
  {
    address: "0:a45b17f28409229b78360e3290420f13e4fe20f90d7e2bf8c4ac6703259e22fa",
    name: "Tonstakers",
    kind: "liquidTF",
    apy: 13,
    minStake: "1000000000",
    tvl: "0",
    liquidJetton: "EQDNhy-nxYFgUqzfUzImBEP67JqsyMIcyk2S5_RwNNEYku0k",
    fallback: true,
    apySource: "reference",
  },
  {
    address: "0:a44757069a7b04e393782b4a2d3e5e449f19d16a4986a9e25436e6b97e45a16a",
    name: "Whales Nominators Queue #1",
    kind: "whales",
    apy: 0,
    minStake: "50000000000",
    tvl: "0",
    liquidJetton: null,
    fallback: true,
  },
  {
    address: "0:c5be7c6ec80da880d3cea048f596ef7af14e0f3fcfc5cc97eb39652c8bfa3508",
    name: "Whales Club Queue #1",
    kind: "whales",
    apy: 0,
    minStake: "50000000000",
    tvl: "0",
    liquidJetton: null,
    fallback: true,
  },
];

export function resetStakingPoolsCache() {
  cache = null;
}

export async function stakingPools(): Promise<StakingPool[]> {
  if (cache && Date.now() - cache.at < 600_000) return cache.pools;
  try {
    const key = process.env["TONAPI_KEY"];
    const r = await fetch("https://tonapi.io/v2/staking/pools?include_unverified=false", { headers: key ? { Authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`tonapi ${r.status}`);
    const d = (await r.json()) as { pools: { address: string; name: string; implementation: string; apy: number; min_stake: number; total_amount: number; verified: boolean; liquid_jetton_master?: string }[] };
    const pools = d.pools.filter((p) => p.verified && isPoolKind(p.implementation)).map((p) => ({
      address: p.address, name: p.implementation === "tf" ? `TON Nominator ${p.address.slice(-4)}` : p.name, kind: p.implementation as PoolKind,
      apy: Math.round(p.apy * 100) / 100, minStake: String(p.min_stake), tvl: String(p.total_amount), liquidJetton: p.liquid_jetton_master ?? null,
      apySource: "live" as const,
    })).sort((a, b) => Number(BigInt(a.minStake) - BigInt(b.minStake)) || b.apy - a.apy);
    cache = { at: Date.now(), pools: pools.length > 0 ? pools : FALLBACK_STAKING_POOLS };
  } catch (e) {
    console.error(e);
    if (!cache) return FALLBACK_STAKING_POOLS;
  }
  return cache!.pools;
}
