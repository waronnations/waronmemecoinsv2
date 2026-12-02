// Live server fetcher for Yield Intelligence Matrix:
// - Tonstakers APY (live Tonstakers / TonAPI with ~13% reference fallback)
// - $LOCKET live 24h volume, price, market cap, liquidity, holders (GeckoTerminal + STON.fi + TonAPI)
// 5-minute in-memory cache so tab/modal switches never hammer upstream APIs.
import { stakingPools, FALLBACK_STAKING_POOLS } from "@/lib/staking/pools.server";
import {
  LOCKET_CONTRACT,
  TONSTAKERS_REFERENCE_APY,
  type LocketMarketSnapshot,
  type YieldMatrixSnapshot,
} from "./yield-matrix";

const CACHE_MS = 300_000; // 5 minutes
const TON_MASTER = "EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c";

let cache: { at: number; data: YieldMatrixSnapshot } | null = null;
let inflight: Promise<YieldMatrixSnapshot> | null = null;

export function resetYieldMatrixCache() {
  cache = null;
  inflight = null;
}

async function fetchJson<T>(url: string, headers?: Record<string, string>, timeoutMs = 6000): Promise<T | null> {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchTonstakersLiveApy(): Promise<number | null> {
  const data = await fetchJson<{ apy?: number; apr?: number }>(
    "https://api.tonstakers.com/api/v1/apr",
    { Accept: "application/json" },
    3500,
  );
  const raw = data?.apy ?? data?.apr;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) return null;
  // API may return decimal (0.13) or percentage (13.0)
  const pct = raw < 1 ? raw * 100 : raw;
  return Math.round(pct * 100) / 100;
}

async function fetchGramPriceUsd(): Promise<number> {
  const gt = await fetchJson<{ data?: { attributes?: { price_usd?: string } } }>(
    `https://api.geckoterminal.com/api/v2/networks/ton/tokens/${TON_MASTER}`,
    { Accept: "application/json" },
    4500,
  );
  const gtPrice = Number(gt?.data?.attributes?.price_usd ?? 0);
  if (Number.isFinite(gtPrice) && gtPrice > 0) return gtPrice;

  const ston = await fetchJson<{ asset?: { dex_price_usd?: string; third_party_price_usd?: string } }>(
    `https://api.ston.fi/v1/assets/${TON_MASTER}`,
    { Accept: "application/json" },
    4500,
  );
  const stonPrice = Number(ston?.asset?.dex_price_usd ?? ston?.asset?.third_party_price_usd ?? 0);
  return Number.isFinite(stonPrice) && stonPrice > 0 ? stonPrice : 0;
}

async function fetchLocketSnapshot(): Promise<LocketMarketSnapshot> {
  const key = process.env["TONAPI_KEY"];
  const [gt, tonapi] = await Promise.all([
    fetchJson<{
      data?: {
        attributes?: {
          price_usd?: string;
          fdv_usd?: string;
          market_cap_usd?: string | null;
          total_reserve_in_usd?: string;
          volume_usd?: { h24?: string };
        };
      };
    }>(
      `https://api.geckoterminal.com/api/v2/networks/ton/tokens/${LOCKET_CONTRACT}`,
      { Accept: "application/json" },
      5500,
    ),
    fetchJson<{ holders_count?: number; total_supply?: string; metadata?: { decimals?: string } }>(
      `https://tonapi.io/v2/jettons/${LOCKET_CONTRACT}`,
      key ? { Authorization: `Bearer ${key}` } : undefined,
      4500,
    ),
  ]);

  const attr = gt?.data?.attributes;
  const holdersCount = typeof tonapi?.holders_count === "number" && tonapi.holders_count > 0 ? tonapi.holders_count : null;

  let priceUsd = Number(attr?.price_usd ?? 0);
  let volume24hUsd = Number(attr?.volume_usd?.h24 ?? 0);
  let marketCapUsd = Number(attr?.market_cap_usd ?? attr?.fdv_usd ?? 0);
  let liquidityUsd = Number(attr?.total_reserve_in_usd ?? 0);

  // Fallback to STON.fi asset endpoint if GeckoTerminal returned no price
  if (!(priceUsd > 0)) {
    const ston = await fetchJson<{ asset?: { dex_price_usd?: string; third_party_price_usd?: string } }>(
      `https://api.ston.fi/v1/assets/${LOCKET_CONTRACT}`,
      { Accept: "application/json" },
      4500,
    );
    priceUsd = Number(ston?.asset?.dex_price_usd ?? ston?.asset?.third_party_price_usd ?? 0);
  }

  // Derive market cap from TonAPI total supply * price if GeckoTerminal omitted FDV
  if (!(marketCapUsd > 0) && priceUsd > 0 && tonapi?.total_supply) {
    const decimals = Number(tonapi.metadata?.decimals ?? 9);
    const supply = Number(tonapi.total_supply) / Math.pow(10, Number.isFinite(decimals) ? decimals : 9);
    if (Number.isFinite(supply) && supply > 0) marketCapUsd = supply * priceUsd;
  }

  const hasLive = Number.isFinite(priceUsd) && priceUsd > 0 && Number.isFinite(marketCapUsd) && marketCapUsd > 0;

  return {
    contract: LOCKET_CONTRACT,
    priceUsd: Number.isFinite(priceUsd) ? priceUsd : 0,
    volume24hUsd: Number.isFinite(volume24hUsd) ? volume24hUsd : 0,
    marketCapUsd: Number.isFinite(marketCapUsd) ? marketCapUsd : 0,
    liquidityUsd: Number.isFinite(liquidityUsd) ? liquidityUsd : 0,
    holdersCount,
    source: hasLive ? "live" : "unavailable",
  };
}

export async function getYieldMatrixData(): Promise<YieldMatrixSnapshot> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  if (inflight) return inflight;

  inflight = (async () => {
    const [pools, directTsApy, gramPriceUsd, locket] = await Promise.all([
      stakingPools(),
      fetchTonstakersLiveApy(),
      fetchGramPriceUsd(),
      fetchLocketSnapshot(),
    ]);

    const tsPool =
      pools.find((p) => /tonstakers/i.test(p.name)) ??
      FALLBACK_STAKING_POOLS[0]!;

    let apyPct = TONSTAKERS_REFERENCE_APY;
    let source: "live" | "reference" = "reference";

    if (tsPool.apy > 0 && !tsPool.fallback) {
      apyPct = tsPool.apy;
      source = "live";
    } else if (directTsApy !== null && directTsApy > 0) {
      apyPct = directTsApy;
      source = "live";
    }

    const data: YieldMatrixSnapshot = {
      updatedAt: Date.now(),
      gramPriceUsd,
      tonstakers: {
        name: tsPool.name,
        address: tsPool.address,
        liquidJetton: tsPool.liquidJetton,
        apyPct,
        source,
      },
      locket,
    };
    cache = { at: Date.now(), data };
    return data;
  })();

  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}