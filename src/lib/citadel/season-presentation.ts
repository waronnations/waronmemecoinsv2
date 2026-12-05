/** Presentation evidence only; never constructs a balance or settlement from game credits. */
export interface CitadelSeasonEvidence {
  seasonId: string;
  vaultUsdt: number;
  projectedUsdt: number;
  battlesWon: number;
  battleScore: number;
  multiplier: number;
  endsAt: number | null;
  observedAt: number;
  source: "verified";
}

export interface CitadelPayoutEvidence {
  seasonId: string;
  amountUsdt: number;
  status: "pending" | "paid";
  transactionHash: string | null;
}

/** Celebrate only a verified win that increased the same season's projected share. */
export function confirmedSpoilsDelta(previous: CitadelSeasonEvidence | null, next: CitadelSeasonEvidence | null): number {
  if (!previous || !next || previous.seasonId !== next.seasonId || next.observedAt <= previous.observedAt || next.battlesWon <= previous.battlesWon) return 0;
  const delta = next.projectedUsdt - previous.projectedUsdt;
  return Number.isFinite(delta) && delta > 0 ? Math.round(delta * 1e6) / 1e6 : 0;
}

export function isConfirmedPayout(payout: CitadelPayoutEvidence | null): boolean {
  return Boolean(payout && payout.status === "paid" && payout.transactionHash?.trim() && Number.isFinite(payout.amountUsdt) && payout.amountUsdt > 0);
}

export function countdownLabel(endsAt: number | null, now: number | null): string {
  if (!endsAt || now === null || !Number.isFinite(endsAt)) return "Schedule pending";
  const seconds = Math.max(0, Math.floor((endsAt - now) / 1000));
  if (seconds === 0) return "Awaiting settlement";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(seconds / 86400)}d ${pad(Math.floor(seconds / 3600) % 24)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
}