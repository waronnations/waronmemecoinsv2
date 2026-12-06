import type { TopCoin } from "@/lib/memewar/top100";
import { momentumFor } from "@/lib/market/momentum";

export const FIELD_SIZE = 10;
export const FIELD_TILES = 100;
export const WEEK_MS = 7 * 24 * 60 * 60_000;
export const CONTRIBUTION_CAP = 2_000;
export type ArmyCoin = TopCoin & { change24h: number | null; volumeX: number };
export type Unit = { master: string; tier: number };
export type Field = { tiles: (Unit | null)[]; army: string; merges: number; streak: number; artillery: number; absorbed: number; spawns: number; lost: number; ring: number; status: "active" | "won" | "lost"; turns: number };
export type FieldAction = { type: "move"; from: number; to: number } | { type: "spawn" } | { type: "tick" } | { type: "restart" } | { type: "switch"; army: string };
export type FieldResult = { field: Field; kind: "merge" | "absorb" | "move" | "spawn" | "radiation" | "restart" | "switch" | "none"; tier: number; error: string | null; points: number; artillery: boolean };

export function battleWeek(now: number) {
  const d = new Date(now);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  const startsAt = d.getTime();
  return { startsAt, endsAt: startsAt + WEEK_MS };
}
export function radiationRing(now: number, startsAt: number) {
  return Math.min(5, Math.max(0, Math.floor((now - startsAt) / WEEK_MS * 5)));
}
export function tileLost(index: number, ring: number) {
  const x = index % FIELD_SIZE, y = Math.floor(index / FIELD_SIZE);
  return x < ring || y < ring || x >= FIELD_SIZE - ring || y >= FIELD_SIZE - ring;
}
export function neighboring(a: number, b: number) {
  return Math.abs(a % FIELD_SIZE - b % FIELD_SIZE) + Math.abs(Math.floor(a / FIELD_SIZE) - Math.floor(b / FIELD_SIZE)) === 1;
}
export function fieldMomentum(coin?: ArmyCoin) {
  const momentum = momentumFor(coin?.change24h, coin?.volumeX);
  const status = momentum.status === "radiation" ? "wounded" : momentum.status === "overcharge" || momentum.status === "frenzy" ? "overheated" : "steady";
  return { ...momentum, fieldStatus: status, fieldLabel: status === "wounded" ? "Wounded" : status === "overheated" ? "Overheated" : "Holding" };
}
export function newField(army: string, catalog: ArmyCoin[], ring = 0): Field {
  const rivals = catalog.filter(c => c.master !== army);
  const tiles: (Unit | null)[] = Array.from({ length: FIELD_TILES }, () => null);
  tiles[44] = { master: army, tier: 1 };
  tiles[45] = { master: army, tier: 1 };
  tiles[54] = { master: army, tier: 1 };
  tiles[55] = { master: army, tier: 1 };
  const positions = [34, 35, 43, 46, 53, 56, 64, 65, 22, 27, 72, 77];
  positions.forEach((i, n) => { const rival = rivals[n % Math.max(1, rivals.length)]; if (rival && !tileLost(i, ring)) tiles[i] = { master: rival.master, tier: 1 + (n % 2) }; });
  if (ring === 4 && rivals[0]) { tiles[54] = { master: rivals[0].master, tier: 1 }; tiles[55] = { master: rivals[0].master, tier: 1 }; }
  if (ring >= 5) tiles.fill(null);
  return { tiles, army, merges: 0, streak: 0, artillery: 0, absorbed: 0, spawns: 0, lost: 0, ring, status: ring >= 5 ? "lost" : "active", turns: 0 };
}
export function applyFieldAction(previous: Field, action: FieldAction, catalog: ArmyCoin[], ring = previous.ring): FieldResult {
  const f: Field = { ...previous, tiles: previous.tiles.map(u => u ? { ...u } : null) };
  const result: FieldResult = { field: f, kind: "none", tier: 0, error: null, points: 0, artillery: false };
  for (let i = 0; i < FIELD_TILES; i++) if (tileLost(i, ring) && f.tiles[i]) { f.tiles[i] = null; f.lost++; }
  f.ring = Math.max(f.ring, ring);
  if (action.type === "switch") {
    if (!catalog.some(c => c.master === action.army)) return { ...result, error: "Unknown army" };
    return { ...result, field: newField(action.army, catalog, f.ring), kind: "switch" };
  }
  if (action.type === "restart") return { ...result, field: newField(f.army, catalog, f.ring), kind: "restart" };
  if (!f.tiles.some(u => u?.master === f.army) || f.ring >= 5) f.status = "lost";
  if (action.type === "tick") return { ...result, kind: "radiation" };
  if (f.status !== "active") return { ...result, error: "Battle finished" };
  const coin = catalog.find(c => c.master === f.army);
  const m = fieldMomentum(coin);
  if (action.type === "spawn") {
    const count = m.fieldStatus === "wounded" ? 2 : 1;
    const free = f.tiles.map((u, i) => !u && !tileLost(i, f.ring) ? i : -1).filter(i => i >= 0).sort((a,b) => Math.abs(a % 10 - 4.5) + Math.abs(Math.floor(a/10)-4.5) - Math.abs(b % 10 - 4.5) - Math.abs(Math.floor(b/10)-4.5));
    if (!free.length) return { ...result, error: "No safe deployment tile" };
    free.slice(0, count).forEach(i => { f.tiles[i] = { master: f.army, tier: 1 }; f.spawns++; });
    f.streak = 0; f.turns++;
    return { ...result, kind: "spawn", tier: 1 };
  }
  if (!Number.isInteger(action.from) || !Number.isInteger(action.to) || action.from < 0 || action.to < 0 || action.from >= 100 || action.to >= 100 || action.from === action.to) return { ...result, error: "Choose two different tiles" };
  const source = f.tiles[action.from], target = f.tiles[action.to];
  if (!source || source.master !== f.army) return { ...result, error: "Only your army can move" };
  if (tileLost(action.to, f.ring)) return { ...result, error: "Tile lost to radiation" };
  if (!target) { f.tiles[action.to] = source; f.tiles[action.from] = null; f.streak = 0; result.kind = "move"; }
  else if (target.master === source.master && target.tier === source.tier) {
    if (source.tier >= 10) return { ...result, error: "Maximum tier reached" };
    target.tier++; f.tiles[action.from] = null; f.merges++; f.streak++; result.kind = "merge"; result.tier = target.tier;
    result.points = Math.max(1, Math.round(5 * m.mult));
    if (f.streak === 3) {
      f.streak = 0; f.artillery++; result.artillery = true;
      f.tiles.forEach((u, i) => { if (u && u.master !== f.army && neighboring(i, action.to)) { f.tiles[i] = null; f.absorbed++; } });
    }
  } else if (target.master !== source.master && source.tier > target.tier && neighboring(action.from, action.to)) {
    f.tiles[action.to] = source; f.tiles[action.from] = null; f.absorbed++; f.streak = 0; result.kind = "absorb"; result.tier = source.tier;
    result.points = m.fieldStatus === "wounded" ? 8 : Math.round(6 * m.mult);
    if (m.fieldStatus === "overheated" && f.absorbed % 5 === 0) source.tier = Math.max(1, source.tier - 1);
  } else return { ...result, error: target.master === source.master ? "Merge equal tiers of the same coin" : "Absorb a weaker rival on a neighboring tile" };
  f.turns++;
  if (f.merges > 0 && f.tiles.every(u => !u || u.master === f.army)) f.status = "won";
  return result;
}
export function soldierRank(score: number) {
  return score >= 1500 ? "General" : score >= 1000 ? "Colonel" : score >= 500 ? "Captain" : score >= 100 ? "Sergeant" : "Recruit";
}

export type BattleSession = { id: string; revision: number; field: Field; catalog: ArmyCoin[]; contribution: number; wins: number; freePacks: number; deserter: boolean; endsAt: number };
