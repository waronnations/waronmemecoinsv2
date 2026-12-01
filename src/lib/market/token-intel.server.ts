// Per-token intel from GeckoTerminal: 24h move, volume surge and the DEX venues
// that hold liquidity. 10-minute cache per token keeps the free API limit.
import { volumeSurge } from "@/lib/syndicate/indicators";
import { momentumFor, type Momentum } from "./momentum";
import { URANUS_CA, type AdmissionInput } from "@/lib/dex/launchpad-filter";

export type TokenIntel = {
  master: string;
  change24h: number | null;
  volumeX: number;
  venues: string[];
  poolUrl: string | null;
  momentum: Momentum;
  audit?: AdmissionInput;
};
const API = "https://api.geckoterminal.com/api/v2/networks/ton";
const TTL = 10 * 60_000;
const cache = new Map<string, { at: number; v: TokenIntel }>();
const DEX: Record<string, string> = {
  stonfi: "STON.fi",
  stonfi_v2: "STON.fi",
  ston_fi: "STON.fi",
  ston_fi_v2: "STON.fi",
  dedust: "DeDust",
  dedust_v2: "DeDust",
  tonco: "TONCO",
  tonco_v2: "TONCO",
  x1000: "x1000 Uranus",
  uranus: "x1000 Uranus",
  uranus_x1000: "x1000 Uranus",
  coffee: "Coffee DEX",
  swap_coffee: "Coffee DEX",
  bidask: "BidAsk",
  moon: "Moon",
  blum: "Blum",
  megaton: "Megaton",
  tonstakers: "Tonstakers",
};

export function normalizeDexName(rawId: string | undefined): string | null {
  if (!rawId) return null;
  const key = rawId.toLowerCase().replace(/-/g, "_");
  return DEX[key] ?? null;
}

async function gt<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`${API}${path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(6000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

export type GtPool = {
  attributes: { address: string; reserve_in_usd?: string; price_change_percentage?: { h24?: string } };
  relationships: {
    base_token?: { data?: { id?: string } };
    quote_token?: { data?: { id?: string } };
    dex?: { data?: { id?: string } };
  };
};

export function parseTokenPools(master: string, rawPools: GtPool[]) {
  const target = `ton_${master}`;
  const matched = rawPools
    .filter((p) => p.relationships.base_token?.data?.id === target || p.relationships.quote_token?.data?.id === target)
    .sort((a, b) => Number(b.attributes.reserve_in_usd ?? 0) - Number(a.attributes.reserve_in_usd ?? 0));
  const top = matched[0] ?? null;
  const isBase = top ? top.relationships.base_token?.data?.id === target : true;
  const rawChange = top?.attributes.price_change_percentage?.h24;
  let change24h: number | null = rawChange == null || !Number.isFinite(Number(rawChange)) ? null : Number(rawChange);
  if (change24h !== null && !isBase && change24h > -99.9) {
    change24h = Math.round(((1 / (1 + change24h / 100) - 1) * 100) * 100) / 100;
  }
  const venues = [...new Set(matched.map((p) => normalizeDexName(p.relationships.dex?.data?.id)).filter((x): x is string => !!x))];
  return { top, isBase, change24h, venues };
}

async function fetchJettonAudit(master: string): Promise<AdmissionInput | undefined> {
  try {
    const key = process.env["TONAPI_KEY"];
    const r = await fetch(`https://tonapi.io/v2/jettons/${encodeURIComponent(master)}`, {
      headers: key ? { Authorization: `Bearer ${key}`, Accept: "application/json" } : { Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return undefined;
    const j = (await r.json()) as { total_supply?: string; mintable?: boolean; admin?: { address?: string }; metadata?: { decimals?: string } };
    if (!j || typeof j.total_supply !== "string") return undefined;
    const decimals = Number(j.metadata?.decimals ?? 9);
    const rawSupply = Number(j.total_supply);
    const totalSupply = Number.isFinite(rawSupply) && Number.isFinite(decimals) ? rawSupply / 10 ** decimals : null;
    const adminAddress = j.mintable === false ? null : (j.admin?.address ?? null);
    return {
      launchpad: master === URANUS_CA ? "uranus" : null,
      totalSupply,
      adminAddress,
      lpBurnedOrLockedShare: null,
    };
  } catch {
    return undefined;
  }
}

export async function getTokenIntel(master: string): Promise<TokenIntel> {
  const hit = cache.get(master);
  if (hit && Date.now() - hit.at < TTL) return hit.v;
  const [poolRes, audit] = await Promise.all([
    gt<{ data: GtPool[] }>(`/tokens/${master}/pools?page=1`),
    fetchJettonAudit(master),
  ]);
  const { top, isBase, change24h, venues } = parseTokenPools(master, poolRes?.data ?? []);
  let volumeX = 0;
  if (top) {
    const side = isBase ? "base" : "quote";
    const o = await gt<{ data: { attributes: { ohlcv_list: number[][] } } }>(`/pools/${top.attributes.address}/ohlcv/day?limit=15&token=${side}`);
    volumeX = volumeSurge((o?.data.attributes.ohlcv_list ?? []).slice().reverse().map((k) => k[5] ?? 0));
  }
  const v: TokenIntel = {
    master,
    change24h,
    volumeX,
    venues,
    poolUrl: top ? `https://www.geckoterminal.com/ton/pools/${top.attributes.address}` : null,
    momentum: momentumFor(change24h, volumeX),
    ...(audit ? { audit } : {}),
  };
  if (top || !hit) cache.set(master, { at: Date.now(), v });
  return top || !hit ? v : hit.v;
}

/** Points multiplier for a coin at settlement; unreadable feed → 1. */
export async function momentumMult(master: string | null | undefined): Promise<number> {
  if (!master || master === "TON") return 1;
  return getTokenIntel(master).then((i) => i.momentum.mult).catch(() => 1);
}
