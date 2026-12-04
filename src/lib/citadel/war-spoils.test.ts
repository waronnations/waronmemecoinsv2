import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  CITADEL_GOVERNANCE,
  GRAM_SPLIT,
  LOCKET_MASTER,
  USDT_MASTER,
  computeBattleScore,
  computeSeasonWarSpoils,
  effectiveWarSpoilsWeight,
  feedWeeklyBattleUsdt,
  locketPowerMultiplier,
  splitGramRewards,
  triggerSeasonApocalypse,
} from "./war-spoils";

describe("Locket Citadel 50/50 GRAM split", () => {
  it("splits GRAM rewards 50/50 between $LOCKET buyback and USD₮ Season Vault", () => {
    expect(GRAM_SPLIT.locketBuyback).toBe(0.5);
    expect(GRAM_SPLIT.usdtSeasonVault).toBe(0.5);
    expect(CITADEL_GOVERNANCE.supportedAssets).toEqual(["$LOCKET", "GRAM", "USD₮"]);
    expect(LOCKET_MASTER).toBe("EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq");
    expect(USDT_MASTER).toBe("EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs");

    const split = splitGramRewards(250);
    expect(split.locketBuybackGram).toBe(125);
    expect(split.usdtSeasonVaultGram).toBe(125);
  });

  it("clamps invalid or negative GRAM inflows to zero", () => {
    expect(splitGramRewards(-10)).toEqual({ totalGram: 0, locketBuybackGram: 0, usdtSeasonVaultGram: 0 });
    expect(splitGramRewards(Number.NaN)).toEqual({ totalGram: 0, locketBuybackGram: 0, usdtSeasonVaultGram: 0 });
  });
});

describe("Skill-first War Spoils prize pool", () => {
  it("pays zero USD₮ war spoils for holding $LOCKET with zero battle actions", () => {
    const passiveWhale = {
      id: "whale",
      record: { battlesWon: 0, wardsDefended: 0, raids: 0, missions: 0 },
      locketBalance: 5_000_000,
    };
    const activeScout = {
      id: "scout",
      record: { battlesWon: 2, wardsDefended: 1, raids: 1, missions: 1 },
      locketBalance: 0,
    };
    expect(effectiveWarSpoilsWeight(passiveWhale.record, passiveWhale.locketBalance)).toBe(0);
    const shares = computeSeasonWarSpoils(1000, [passiveWhale, activeScout]);
    const whaleShare = shares.find((s) => s.id === "whale")!;
    const scoutShare = shares.find((s) => s.id === "scout")!;
    expect(whaleShare.projectedUsdt).toBe(0);
    expect(scoutShare.projectedUsdt).toBe(1000);
  });

  it("caps the $LOCKET power multiplier at 2.50x so high skill out-earns low-skill whales", () => {
    expect(locketPowerMultiplier(0)).toBe(1);
    expect(locketPowerMultiplier(10_000)).toBe(2.5);
    expect(locketPowerMultiplier(999_999_999)).toBe(2.5);

    const skilledCommander = {
      id: "skilled",
      record: { battlesWon: 10, wardsDefended: 8, raids: 6, missions: 5 }, // score = 256
      locketBalance: 0, // 1.0x -> weight 256
    };
    const casualWhale = {
      id: "casual-whale",
      record: { battlesWon: 2, wardsDefended: 1, raids: 1, missions: 1 }, // score = 44
      locketBalance: 1_000_000, // 2.5x -> weight 110
    };
    expect(computeBattleScore(skilledCommander.record)).toBe(256);
    const shares = computeSeasonWarSpoils(1000, [skilledCommander, casualWhale]);
    const skilled = shares.find((s) => s.id === "skilled")!;
    const whale = shares.find((s) => s.id === "casual-whale")!;
    expect(skilled.projectedUsdt).toBeGreaterThan(whale.projectedUsdt);
    expect(skilled.projectedUsdt + whale.projectedUsdt).toBeCloseTo(1000, 4);
  });
});

describe("Recurring Season Apocalypse", () => {
  it("feeds weekly battles into the active season vault, settles only that season, and opens Season N+1", () => {
    let season = {
      seasonNumber: 1,
      seasonLengthWeeks: null as number | null,
      weeklyBattlesCompleted: 0,
      activeSeasonUsdtVault: 0,
      lastClosedSeasonNumber: null as number | null,
      lastClosedSeasonUsdtVault: 0,
    };
    season = feedWeeklyBattleUsdt(season, 400);
    season = feedWeeklyBattleUsdt(season, 600);
    expect(season.weeklyBattlesCompleted).toBe(2);
    expect(season.activeSeasonUsdtVault).toBe(1000);

    const finale = triggerSeasonApocalypse(season);
    expect(finale.closedSeasonNumber).toBe(1);
    expect(finale.settledUsdtPool).toBe(1000);
    expect(finale.nextSeason.seasonNumber).toBe(2);
    expect(finale.nextSeason.activeSeasonUsdtVault).toBe(0);
    expect(finale.nextSeason.weeklyBattlesCompleted).toBe(0);
    expect(finale.nextSeason.lastClosedSeasonNumber).toBe(1);
    expect(finale.nextSeason.lastClosedSeasonUsdtVault).toBe(1000);
  });
});

describe("Non-security wording compliance", () => {
  function walkTsx(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) out.push(...walkTsx(full));
      else if (full.endsWith(".tsx") && !full.endsWith(".test.tsx")) out.push(full);
    }
    return out;
  }

  it("never uses banned financial terms (APY, returns, passive income, investment) in UI components or routes", () => {
    const banned = /\b(apy|passive income|investment|returns)\b/i;
    const files = [...walkTsx("src/components"), ...walkTsx("src/routes")];
    const violations: string[] = [];
    for (const file of files) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        // Skip code comments and internal TypeScript identifiers/props
        if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
        // Only check visible JSX text / string literals (strip property accesses like .apy / .apyPct)
        const sanitized = line.replace(/\.[a-zA-Z0-9_]*apy[a-zA-Z0-9_]*/gi, "");
        if (banned.test(sanitized)) violations.push(`${file}:${idx + 1}: ${trimmed}`);
      });
    }
    expect(violations).toEqual([]);
  });
});