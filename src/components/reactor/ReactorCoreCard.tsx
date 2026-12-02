// Locket Reactor Core: displays live $LOCKET reflection telemetry when available,
// plus the 33/33/33 Citadel Bunker Tripartite Fee Split preview. Dashes mean unavailable.
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Atom, ChevronRight, Flame, Shield, Swords } from "lucide-react";
import { getYieldMatrixFn } from "@/lib/bunker.functions";
import { useCachedQuery } from "@/lib/cache/use-cached";
import { computeYieldComparison } from "@/lib/bunker/yield-matrix";
import { fmtUsdShort } from "@/components/bunker/format";

const TRIPARTITE_SPLIT = [
  { label: "Locket Heart", pct: "33.3%", detail: "GRAM staking → $LOCKET buybacks", icon: Atom, tone: "text-neon-cyan" },
  { label: "Doomsday Chest", pct: "33.3%", detail: "USD₮ locked for survivors", icon: Shield, tone: "text-neon-green" },
  { label: "$WARDOG Barracks", pct: "33.3%", detail: "50% burn · 50% Garrison", icon: Swords, tone: "text-neon-amber" },
] as const;

export function ReactorCoreCard() {
  const fetchMatrix = useServerFn(getYieldMatrixFn);
  const { data } = useCachedQuery("bunker:yield-matrix:v1", 300_000, () => fetchMatrix());
  const snap = data?.snapshot ?? null;
  const cmp = snap ? computeYieldComparison(snap, 1000) : null;
  const live = snap?.locket.source === "live";

  const stats: [string, string, string][] = [
    ["$LOCKET 24h vol", live ? fmtUsdShort(snap!.locket.volume24hUsd) : "—", "Live DEX"],
    ["3% GRAM pool", live && cmp ? `${cmp.locket.poolDailyReflectionsGram.toFixed(1)}` : "—", "24h to holders"],
    ["Reflection APY", cmp?.locket.apyPct !== null && cmp?.locket.apyPct !== undefined ? `${cmp.locket.apyPct.toFixed(1)}%` : "—", "Annualized"],
  ];

  return (
    <section aria-label="Locket Reactor Core" className="holo-panel space-y-3 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Atom className="h-5 w-5 shrink-0 text-neon-cyan" />
          <h3 className="hud-title text-sm">Locket Reactor Core</h3>
        </div>
        <span className="hud-chip text-[9px] text-neon-cyan">{live ? "LIVE FEED" : "PREVIEW"}</span>
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {stats.map(([label, val, period]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[10px] font-bold text-muted-foreground">{label}</dt>
            <dd className="truncate font-mono text-lg font-black text-neon-cyan" aria-label={val === "—" ? `${label} unavailable` : `${label} ${val}`}>{val}</dd>
            <div className="text-[10px] text-muted-foreground">{period}</div>
          </div>
        ))}
      </dl>
      <div className="space-y-1.5 border-t border-border pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="hud-label flex items-center gap-1 text-[9px]"><Flame className="h-3 w-3 text-neon-amber" /> Citadel Bunker 33 / 33 / 33 split</span>
          <span className="text-[9px] text-muted-foreground">Architecture preview</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {TRIPARTITE_SPLIT.map((slot) => {
            const Icon = slot.icon;
            return (
              <div key={slot.label} className="hud-card p-2">
                <div className="flex items-center justify-between gap-1">
                  <Icon className={`h-3 w-3 shrink-0 ${slot.tone}`} />
                  <span className={`font-mono text-[10px] font-black ${slot.tone}`}>{slot.pct}</span>
                </div>
                <div className="mt-1 truncate text-[10px] font-black text-foreground">{slot.label}</div>
                <div className="text-[9px] leading-tight text-muted-foreground">{slot.detail}</div>
              </div>
            );
          })}
        </div>
        <p className="text-[9px] text-muted-foreground">
          Satellite slots reserved for $PUTYA, $URANUS & verified launchpad LPs. On-chain splitter contract deployment pending.
        </p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-muted-foreground">{live ? "3% tx reflections live on-chain" : "Live reflection feed unavailable"}</span>
        <Link to="/reactor" className="hud-chip inline-flex min-h-10 items-center gap-1 text-xs font-bold text-neon-cyan">
          Reactor <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
}
