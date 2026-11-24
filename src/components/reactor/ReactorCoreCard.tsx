// No revenue/reserve metrics endpoint exists yet. Dashes mean unavailable,
// never a zero balance or a promised return.
import { Link } from "@tanstack/react-router";
import { Atom, ChevronRight } from "lucide-react";

export function ReactorCoreCard() {
  return (
    <section aria-label="Locket Reactor Core" className="holo-panel space-y-3 p-3">
      <div className="flex items-center gap-2">
        <Atom className="h-5 w-5 shrink-0 text-neon-cyan" />
        <h3 className="hud-title text-sm">Locket Reactor Core</h3>
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {[
          ["$LOCKET siphoned", "Total"],
          ["$GRAM generated", "24h"],
          ["APY", "Current"],
        ].map(([label, period]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[10px] font-bold text-muted-foreground">{label}</dt>
            <dd className="font-mono text-xl font-black text-neon-cyan" aria-label={`${label} unavailable`}>—</dd>
            <div className="text-[10px] text-muted-foreground">{period}</div>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-muted-foreground">Live metrics unavailable</span>
        <Link to="/reactor" className="hud-chip inline-flex min-h-10 items-center gap-1 text-xs font-bold text-neon-cyan">
          Reactor <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
}
