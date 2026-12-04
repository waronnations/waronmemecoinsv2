// Locket Citadel War Spoils Engine (pure, deterministic, browser & server safe).
//
// Rules:
//  - Single contract handles only $LOCKET, GRAM, and USD₮ (WARDOG buy/burn retired).
//  - Incoming GRAM rewards split 50/50: 50% $LOCKET buyback, 50% USD₮ Season Vault.
//  - Weekly battles feed the active Season USD₮ Vault.
//  - Recurring Season Apocalypse splits ONLY the active season's USD₮ vault,
//    then opens Season N + 1 with a fresh vault (season length configurable).
//  - Non-security skill-first prize pool: battle actions earn your share; $LOCKET
//    acts strictly as a capped power multiplier. Zero battle actions = 0 USD₮ spoils.

export const LOCKET_MASTER = "EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq";
export const USDT_MASTER = "EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs";

export const GRAM_SPLIT = {
  locketBuyback: 0.5,
  usdtSeasonVault: 0.5,
  locketBuybackBps: 5000,
  usdtSeasonVaultBps: 5000,
} as const;

export const CITADEL_GOVERNANCE = {
  contractName: "Locket Citadel",
  governanceModel: "Timelocked multisig",
  timelockHours: 48,
  supportedAssets: ["$LOCKET", "GRAM", "USD₮"] as const,
} as const;

/** Skill-action weights: tactical play and combat consistency dominate over luck. */
export const BATTLE_ACTION_WEIGHTS = {
  battlesWon: 12,
  wardsDefended: 10,
  raids: 6,
  missions: 4,
} as const;

/**
 * $LOCKET Power Multiplier: sublinear anti-whale curve capped at 2.50x.
 * Applied ONLY to active battle score — never pays out for holding alone.
 */
export const LOCKET_MULTIPLIER_BASE = 1;
export const LOCKET_MULTIPLIER_MAX_BONUS = 1.5; // max total multiplier = 2.50x
export const LOCKET_MULTIPLIER_SCALE = 0.015; // 10,000 $LOCKET -> +1.50x cap

export interface BattleRecord {
  battlesWon: number;
  wardsDefended: number;
  raids: number;
  missions: number;
}

export interface SeasonPlayerInput {
  id: string;
  record: BattleRecord;
  locketBalance: number;
}

export interface PlayerWarSpoilsShare {
  id: string;
  battleScore: number;
  locketMultiplier: number;
  effectiveWeight: number;
  sharePct: number;
  projectedUsdt: number;
}

export interface GramSplitAllocation {
  totalGram: number;
  locketBuybackGram: number;
  usdtSeasonVaultGram: number;
}

export interface RecurringSeasonState {
  seasonNumber: number;
  /** Null while season length is undecided/open-ended; positive integer weeks when fixed. */
  seasonLengthWeeks: number | null;
  weeklyBattlesCompleted: number;
  activeSeasonUsdtVault: number;
  lastClosedSeasonNumber: number | null;
  lastClosedSeasonUsdtVault: number;
}

const clean = (v: number): number => (Number.isFinite(v) && v > 0 ? v : 0);
const round6 = (v: number): number => Math.round((v + Number.EPSILON) * 1e6) / 1e6;

/** Splits incoming GRAM rewards 50/50 between $LOCKET buybacks and the USD₮ Season Vault. */
export function splitGramRewards(gramAmount: number): GramSplitAllocation {
  const totalGram = clean(gramAmount);
  const locketBuybackGram = round6(totalGram * GRAM_SPLIT.locketBuyback);
  const usdtSeasonVaultGram = round6(totalGram - locketBuybackGram);
  return { totalGram, locketBuybackGram, usdtSeasonVaultGram };
}

/** Pure skill score earned through active battle record and tactical actions. */
export function computeBattleScore(record: BattleRecord): number {
  return (
    clean(record.battlesWon) * BATTLE_ACTION_WEIGHTS.battlesWon +
    clean(record.wardsDefended) * BATTLE_ACTION_WEIGHTS.wardsDefended +
    clean(record.raids) * BATTLE_ACTION_WEIGHTS.raids +
    clean(record.missions) * BATTLE_ACTION_WEIGHTS.missions
  );
}

/**
 * Sublinear $LOCKET power multiplier (1.00x .. 2.50x).
 * Holding $LOCKET boosts battle score; it never creates a share without battle activity.
 */
export function locketPowerMultiplier(locketBalance: number): number {
  const bal = clean(locketBalance);
  if (bal <= 0) return LOCKET_MULTIPLIER_BASE;
  const bonus = Math.min(LOCKET_MULTIPLIER_MAX_BONUS, LOCKET_MULTIPLIER_SCALE * Math.sqrt(bal));
  return Math.round((LOCKET_MULTIPLIER_BASE + bonus) * 100) / 100;
}

/** Effective War Spoils weight: strictly 0 when the player has zero battle actions. */
export function effectiveWarSpoilsWeight(record: BattleRecord, locketBalance: number): number {
  const score = computeBattleScore(record);
  if (score <= 0) return 0;
  return score * locketPowerMultiplier(locketBalance);
}

/**
 * Computes real-time USD₮ war-spoils allocations for the active season's vault.
 * Only active players (battleScore > 0) share the prize pool.
 */
export function computeSeasonWarSpoils(
  seasonVaultUsdt: number,
  players: SeasonPlayerInput[],
): PlayerWarSpoilsShare[] {
  const pool = clean(seasonVaultUsdt);
  const scored = players.map((p) => {
    const battleScore = computeBattleScore(p.record);
    const locketMultiplier = locketPowerMultiplier(p.locketBalance);
    const effectiveWeight = battleScore > 0 ? battleScore * locketMultiplier : 0;
    return { id: p.id, battleScore, locketMultiplier, effectiveWeight };
  });
  const totalWeight = scored.reduce((sum, p) => sum + p.effectiveWeight, 0);
  return scored.map((p) => {
    const ratio = totalWeight > 0 ? p.effectiveWeight / totalWeight : 0;
    return {
      ...p,
      sharePct: Math.round(ratio * 10_000) / 100,
      projectedUsdt: round6(pool * ratio),
    };
  });
}

/** Feeds a weekly battle's USD₮ share into the active season's vault. */
export function feedWeeklyBattleUsdt(state: RecurringSeasonState, addedUsdt: number): RecurringSeasonState {
  return {
    ...state,
    weeklyBattlesCompleted: state.weeklyBattlesCompleted + 1,
    activeSeasonUsdtVault: round6(state.activeSeasonUsdtVault + clean(addedUsdt)),
  };
}

/**
 * Triggers a Recurring Season Apocalypse:
 *  - Locks ONLY the active season's USD₮ vault for war-spoils claims.
 *  - Resets the active season vault to 0 and immediately opens Season N + 1.
 */
export function triggerSeasonApocalypse(state: RecurringSeasonState): {
  closedSeasonNumber: number;
  settledUsdtPool: number;
  nextSeason: RecurringSeasonState;
} {
  const settledUsdtPool = round6(clean(state.activeSeasonUsdtVault));
  return {
    closedSeasonNumber: state.seasonNumber,
    settledUsdtPool,
    nextSeason: {
      seasonNumber: state.seasonNumber + 1,
      seasonLengthWeeks: state.seasonLengthWeeks,
      weeklyBattlesCompleted: 0,
      activeSeasonUsdtVault: 0,
      lastClosedSeasonNumber: state.seasonNumber,
      lastClosedSeasonUsdtVault: settledUsdtPool,
    },
  };
}