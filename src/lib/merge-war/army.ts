import { CONTRIBUTION_CAP } from "./engine";
export const RAID_TARGET = 500;
export const RAID_DURATION_MS = 60 * 60_000;
export const RAID_SCORE_BONUS = 100;
export function cappedContribution(previous: number, points: number, deserter: boolean) {
  if (deserter) return 0;
  return Math.min(CONTRIBUTION_CAP, Math.max(0, Math.floor(previous)) + Math.max(0, Math.floor(points)));
}
export function armyActivityScore(activity: { merges: number; swapUsd: number; winningCalls: number; raids: number; active: boolean }, momentum: number) {
  const free = Math.min(500, Math.max(0, activity.merges)) * 1;
  const swaps = Math.min(200, Math.max(0, activity.swapUsd)) * 5;
  const skill = Math.min(5, Math.max(0, activity.winningCalls)) * 40 + Math.min(5, Math.max(0, activity.raids)) * 50;
  return Math.min(CONTRIBUTION_CAP, Math.floor((free + swaps + skill + (activity.active ? 25 : 0)) * Math.max(0.9, Math.min(1.4, momentum))));
}
export function raidWindow(now: number) { const startsAt = Math.floor(now / RAID_DURATION_MS) * RAID_DURATION_MS; return { startsAt, endsAt: startsAt + RAID_DURATION_MS }; }
export function raidProgress(merges: number) { const progress = Math.max(0, Math.floor(merges)); return { progress, target: RAID_TARGET, complete: progress >= RAID_TARGET, bonus: progress >= RAID_TARGET ? RAID_SCORE_BONUS : 0 }; }
