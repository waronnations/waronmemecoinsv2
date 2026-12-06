import { describe, it, expect } from "vitest";
import { applyFieldAction, newField, battleWeek, radiationRing, tileLost, FIELD_TILES, type ArmyCoin } from "./engine";
import { cappedContribution, raidProgress, RAID_DURATION_MS } from "./army";
const catalog = [{ master: "a", symbol: "A", name: "A", image: null, priceUsd: 1, liquidityUsd: 1, volume24hUsd: 1, rank: 1, tier: "apex", change24h: null, volumeX: 0 }, { master: "b", symbol: "B", name: "B", image: null, priceUsd: 1, liquidityUsd: 1, volume24hUsd: 1, rank: 2, tier: "apex", change24h: null, volumeX: 0 }] as ArmyCoin[];
describe("free coin Battlefield", () => {
 it("has exactly a 10 by 10 field", () => expect(newField("a",catalog).tiles).toHaveLength(FIELD_TILES));
 it("retains rival resistance in the final safe ring", () => { const f=newField("a",catalog,4); expect(f.tiles[54]?.master).toBe("b"); expect(applyFieldAction(f,{type:"move",from:44,to:45},catalog,4).field.status).toBe("active"); });
 it("merges equal same-coin units instantly into the next tier", () => { const r = applyFieldAction(newField("a",catalog),{ type:"move",from:44,to:45 },catalog); expect(r.field.tiles[45]?.tier).toBe(2); expect(r.field.tiles[44]).toBeNull(); expect(r.kind).toBe("merge"); });
 it("rejects unequal same-coin tiers", () => { const f = newField("a",catalog); f.tiles[45] = {master:"a",tier:2}; expect(applyFieldAction(f,{type:"move",from:44,to:45},catalog).error).toBeTruthy(); });
 it("absorbs weaker neighboring rivals but not distant rivals", () => { const f = newField("a",catalog); f.tiles[44] = {master:"a",tier:3}; f.tiles[43] = {master:"b",tier:1}; expect(applyFieldAction(f,{type:"move",from:44,to:43},catalog).kind).toBe("absorb"); expect(applyFieldAction(f,{type:"move",from:44,to:22},catalog).error).toBeTruthy(); });
 it("fires artillery on the third consecutive merge", () => { const f = newField("a",catalog); f.streak=2; const r=applyFieldAction(f,{type:"move",from:44,to:45},catalog); expect(r.artillery).toBe(true); expect(r.field.artillery).toBe(1); expect(r.field.tiles[35]).toBeNull(); });
 it("starts every weekly battle Monday 00:00 UTC", () => { const w=battleWeek(Date.parse("2026-12-06T03:00:00Z")); expect(new Date(w.startsAt).toISOString()).toBe("2026-11-30T00:00:00.000Z"); expect(new Date(w.endsAt).toISOString()).toBe("2026-12-07T00:00:00.000Z"); });
 it("loses edge tiles as radiation closes", () => { expect(tileLost(0,1)).toBe(true); expect(tileLost(44,1)).toBe(false); expect(radiationRing(7*86400_000,0)).toBe(5); });
 it("gives wounded coins two free reinforcements", () => { const coins=catalog.map(c=>({...c,change24h:-10})); const r=applyFieldAction(newField("a",coins),{type:"spawn"},coins); expect(r.field.spawns).toBe(2); expect(r.points).toBe(0); });
 it("wipes a deserter's contribution", () => expect(cappedContribution(500,100,true)).toBe(0));
 it("caps player campaign points", () => expect(cappedContribution(1999,100,false)).toBe(2000));
 it("requires 500 merges for the one-hour squad raid", () => { expect(RAID_DURATION_MS).toBe(3600000); expect(raidProgress(499).complete).toBe(false); expect(raidProgress(500).complete).toBe(true); });
});
