export function claimPortion(available: number, pct: number): number {
  if (!Number.isFinite(available) || available <= 0 || !Number.isFinite(pct) || pct <= 0) return 0;
  return Math.floor(available * Math.min(1, pct) * 100) / 100;
}