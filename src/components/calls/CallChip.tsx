import { Target } from "lucide-react";
import type { ActiveCall } from "@/hooks/use-active-calls";

export function CallChip({ call, compact = false }: { call: ActiveCall; compact?: boolean }) {
  const label = `Cabal Target: +${call.targetPct}% by ${call.cabal ?? call.caller}`;
  return (
    <span title={label} aria-label={label} className="hud-chip inline-flex max-w-full items-center gap-1 truncate text-[0.55rem] text-neon-amber">
      <Target className="h-3 w-3 shrink-0" aria-hidden />
      <span className="truncate">{compact ? `+${call.targetPct}%` : label}</span>
    </span>
  );
}
