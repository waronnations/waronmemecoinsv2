import { RACES, type RaceId } from "@/lib/factions/races";
import type { Dispatch } from "./dispatch";

export type FactionDispatch = Dispatch & {
  raceId: RaceId;
  factionName: string;
  emblem: string;
  source: "ai" | "fallback";
};

const VOICE_CUES: Record<RaceId, string> = {
  wardog: "fierce pack-commander bark, loyal to the squad",
  warcat: "cool, razor-sharp feline tactician with dry swagger",
  frog: "chaotic swamp guerrilla hyped on toxic momentum",
  duck: "fast-talking airborne raid wing leader",
  rat: "scrappy underground tunnel scout obsessed with yield",
  rooster: "loud dawn-raid berserker hyping the frontline",
  ape: "heavy siege veteran speaking in blunt frontline calls",
  pig: "stubborn armored trench defender shrugging off blasts",
  bear: "stoic winter-fortress general waiting out the storm",
  fish: "stealthy deep-water raider watching liquidity currents",
  horse: "relentless cavalry charger riding momentum waves",
  beast: "unstoppable apex vanguard roaring into the breach",
};

export function buildFactionPrompt(raceId: RaceId, base: Dispatch): { instructions: string; input: string } {
  const race = RACES[raceId];
  return {
    instructions: [
      `You are the field correspondent for ${race.name} (${race.short}) in War On Memecoins.`,
      `Voice: ${VOICE_CUES[raceId]}.`,
      "Rewrite the provided public battlefield intel into a punchy in-character dispatch.",
      "Never invent numbers, wallet addresses, prices, or guarantees not present in the intel.",
      'Return strict JSON: {"headline": string, "lines": string[]} with 1 short headline (<= 65 chars) and 2 to 4 crisp bullet lines (<= 110 chars each).',
    ].join(" "),
    input: JSON.stringify({ headline: base.headline, lines: base.lines }),
  };
}

export function buildFactionFallbackDispatch(raceId: RaceId, base: Dispatch): FactionDispatch {
  const race = RACES[raceId];
  return {
    raceId,
    factionName: race.name,
    emblem: race.emblem,
    headline: `${race.short} Wire: ${base.headline}`,
    lines: base.lines.slice(0, 4),
    source: "fallback",
  };
}

export function parseFactionDispatch(raw: string, raceId: RaceId, base: Dispatch): FactionDispatch {
  const fallback = buildFactionFallbackDispatch(raceId, base);
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    const parsed = JSON.parse(trimmed) as { headline?: unknown; lines?: unknown };
    const headline = typeof parsed.headline === "string" ? parsed.headline.trim().slice(0, 90) : "";
    const lines = Array.isArray(parsed.lines)
      ? parsed.lines.filter((line): line is string => typeof line === "string" && line.trim().length > 0).map((line) => line.trim().slice(0, 140)).slice(0, 4)
      : [];
    if (!headline || lines.length === 0) return fallback;
    const race = RACES[raceId];
    return { raceId, factionName: race.name, emblem: race.emblem, headline, lines, source: "ai" };
  } catch {
    return fallback;
  }
}