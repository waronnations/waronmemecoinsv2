// Locket Citadel Core: displays live $LOCKET GRAM reward telemetry when available,
// plus the unified 50/50 GRAM split ($LOCKET buyback / USD₮ Season War Spoils Vault).
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Atom, ChevronRight, Coins, Flame, Lock } from "lucide-react";
import { getYieldMatrixFn } from "@/lib/bunker.functions";
import { useCachedQuery } from "@/lib/cache/use-cached";
import { computeYieldComparison } from "@/lib/bunker/yield-matrix";
import { fmtUsdShort } from "@/components/bunker/format";

const CITADEL_GRAM_SPLIT = [
  { label: "$LOCKET Buyback", pct: "50%", detail: "Half of GRAM rewards buy back $LOCKET", icon: Atom, tone: "text-neon-cyan" },
  { label: "USD₮ Season Vault", pct: "50%", detail: "Half rotates into USD₮ war spoils", icon: Coins, tone: "text-neon-green" },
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
    ["GRAM reward rate", cmp?.locket.apyPct !== null && cmp?.locket.apyPct !== undefined ? `${cmp.locket.apyPct.toFixed(1)}%` : "—", "Annualized"],
  ];

  return (
    <section aria-label="Locket Citadel Core" className="holo-panel space-y-3 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Atom className="h-5 w-5 shrink-0 text-neon-cyan" />
          <h3 className="hud-title text-sm">Locket Citadel Core</h3>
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
          <span className="hud-label flex items-center gap-1 text-[9px]"><Flame className="h-3 w-3 text-neon-cyan" /> Locket Citadel 50 / 50 GRAM split</span>
          <span className="inline-flex items-center gap-1 text-[9px] text-muted-foreground"><Lock className="h-2.5 w-2.5" /> Timelocked multisig</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {CITADEL_GRAM_SPLIT.map((slot) => {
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
          Single contract: $LOCKET, GRAM & USD₮ only (WARDOG buy/burn retired). Weekly battles feed the Season USD₮ War Spoils Vault.
        </p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-muted-foreground">{live ? "3% GRAM reward feed live" : "Live GRAM feed unavailable"}</span>
        <Link to="/reactor" className="hud-chip inline-flex min-h-10 items-center gap-1 text-xs font-bold text-neon-cyan">
          Citadel <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
}
