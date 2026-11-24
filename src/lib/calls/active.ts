// Presentation selection only; settlement remains server-owned.
export type CallSummary = { tokenMaster: string; status: string; expiresAt: string; wardogCommitted: number };

export function activeCalls<T extends CallSummary>(calls: readonly T[], now: number): T[] {
  return calls.filter((c) => c.status === "active" && Date.parse(c.expiresAt) > now)
    .sort((a, b) => b.wardogCommitted - a.wardogCommitted);
}

export function callsByMaster<T extends CallSummary>(calls: readonly T[]): Map<string, T> {
  const result = new Map<string, T>();
  for (const call of calls) {
    const previous = result.get(call.tokenMaster);
    if (!previous || call.wardogCommitted > previous.wardogCommitted) result.set(call.tokenMaster, call);
  }
  return result;
}