import { Target } from "lucide-react";
import type { ActiveCall } from "@/hooks/use-active-calls";

export function CallChip({ call }: { call: ActiveCall }) {
  return (
    <span className="hud-chip inline-flex max-w-full items-center gap-1 truncate text-[0.55rem] text-neon-amber">
      <Target className="h-3 w-3 shrink-0" />
      <span className="truncate">+{call.targetPct}% by {call.cabal ?? call.caller}</span>
    </span>
  );
}
