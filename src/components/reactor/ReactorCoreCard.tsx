// Reactor Core summary for the Bunker screen. Shows only rules the reactor applies today;
// live totals stay hidden until fee routing is on, so no numbers are invented.
import { Link } from "@tanstack/react-router";
import { Atom, ChevronRight } from "lucide-react";
import { PARTNER_FEE_BPS, FEE_TO_LOCKET_SHARE, TREASURY_WALLET } from "@/lib/reactor/locket";

export function ReactorCoreCard() {
  const live = !!TREASURY_WALLET;
  return (
    <Link to="/reactor" className="holo-panel flex items-center gap-3 p-3">
      <Atom className="h-6 w-6 shrink-0 text-neon-cyan" />
      <div className="min-w-0 flex-1">
        <div className="hud-title text-sm">Locket Reactor Core</div>
        <div className="hud-label truncate">
          {PARTNER_FEE_BPS / 100}% swap fee · {FEE_TO_LOCKET_SHARE * 100}% to $LOCKET · {live ? "Live" : "Paused until treasury is set"}
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}
