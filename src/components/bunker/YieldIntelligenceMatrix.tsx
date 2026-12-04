// Citadel Reward Matrix: live comparison between Tonstakers liquid staking (~13% rate)
// and $LOCKET direct GRAM holder reflections (3% of every tx redistributed to all holders).
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Atom, ExternalLink, Flame, Landmark, RefreshCw, TrendingUp } from "lucide-react";
import { getYieldMatrixFn } from "@/lib/bunker.functions";
import { useCachedQuery } from "@/lib/cache/use-cached";
import {
  LOCKET_CONTRACT,
  LOCKET_REFLECTION_TAX_RATE,
  computeYieldComparison,
  sanitizePrincipalGram,
} from "@/lib/bunker/yield-matrix";
import { cn } from "@/lib/utils";
import { hapticSelect } from "@/lib/telegram";
import { fmtUsdShort } from "./format";

const PRESETS = [100, 500, 1000, 5000] as const;

function fmtGram(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "—";
  if (n >= 1000) return `${n.toLocaleString(undefined, { maximumFractionDigits: 1 })} GRAM`;
  if (n >= 1) return `${n.toFixed(2)} GRAM`;
  return `${n.toFixed(4)} GRAM`;
}

function fmtApy(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "—";
  return `${n >= 100 ? n.toFixed(0) : n.toFixed(1)}%`;
}

export function YieldIntelligenceMatrix({ onSelectStake }: { onSelectStake?: () => void }) {
  const fetchMatrix = useServerFn(getYieldMatrixFn);
  const { data, loading, refresh } = useCachedQuery("bunker:yield-matrix:v1", 300_000, () => fetchMatrix());
  const [principalInput, setPrincipalInput] = useState("1000");

  const parsed = Number(principalInput);
  const validInput = principalInput.trim() !== "" && Number.isFinite(parsed) && parsed > 0;
  const principalGram = validInput ? sanitizePrincipalGram(parsed) : 0;

  const snapshot = data?.snapshot ?? null;
  const comparison = useMemo(
    () => (snapshot ? computeYieldComparison(snapshot, principalGram) : null),
    [snapshot, principalGram],
  );

  const winnerText = !comparison
    ? "Loading reward telemetry…"
    : comparison.winner === "locket"
      ? `$LOCKET 3% GRAM rewards lead by +${(comparison.spreadPct ?? 0).toFixed(1)}% rate`
      : comparison.winner === "tonstakers"
        ? `Tonstakers staking leads by +${Math.abs(comparison.spreadPct ?? 0).toFixed(1)}% rate`
        : comparison.winner === "tie"
          ? "Tonstakers and $LOCKET GRAM rewards are effectively tied"
          : "Live $LOCKET volume unavailable — showing Tonstakers baseline";

  const winnerTone =
    comparison?.winner === "locket"
      ? "border-neon-cyan/50 bg-neon-cyan/10 text-neon-cyan"
      : comparison?.winner === "tonstakers"
        ? "border-neon-green/50 bg-neon-green/10 text-neon-green"
        : "border-border bg-secondary/40 text-muted-foreground";

  return (
    <section className="holo-panel space-y-3 p-3.5" aria-labelledby="yield-matrix-title">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 id="yield-matrix-title" className="hud-title flex items-center gap-1.5 text-sm">
            <TrendingUp className="h-4 w-4 shrink-0 text-neon-cyan" /> Citadel Reward Matrix
          </h3>
          <p className="text-[10px] text-muted-foreground">
            Tonstakers staking vs $LOCKET direct GRAM rewards ({Math.round(LOCKET_REFLECTION_TAX_RATE * 100)}% per tx · split 50/50 $LOCKET buyback &amp; USD₮ Season Vault)
          </p>
        </div>
        <button
          type="button"
          aria-label="Refresh reward telemetry"
          onClick={() => { hapticSelect(); void refresh(); }}
          className="hud-chip flex min-h-9 min-w-9 items-center justify-center text-neon-cyan"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
        </button>
      </div>

      <div className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-black", winnerTone)}>
        <Flame className="h-4 w-4 shrink-0" />
        <span className="leading-snug">{winnerText}</span>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="yield-principal" className="hud-label">Compare position (GRAM)</label>
          {snapshot && snapshot.gramPriceUsd > 0 && principalGram > 0 && (
            <span className="font-mono text-[10px] text-muted-foreground">
              ≈ {fmtUsdShort(principalGram * snapshot.gramPriceUsd)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            id="yield-principal"
            inputMode="decimal"
            value={principalInput}
            onChange={(e) => setPrincipalInput(e.target.value.replace(/[^0-9.]/g, "").slice(0, 10))}
            placeholder="1000"
            className="hud-input h-10 flex-1 font-mono text-sm font-black"
          />
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => { hapticSelect(); setPrincipalInput(String(p)); }}
              className={cn(
                "hud-chip min-h-10 px-2 font-mono text-[10px]",
                principalGram === p ? "ring-1 ring-primary text-primary" : "text-muted-foreground",
              )}
            >
              {p >= 1000 ? `${p / 1000}k` : p}
            </button>
          ))}
        </div>
        {!validInput && (
          <p className="text-[10px] text-destructive">Enter a positive GRAM amount to calculate reward projections.</p>
        )}
      </div>

      {loading && !comparison && <div className="hud-card skeleton-shimmer h-36" />}
      {data?.error && <p className="text-[11px] text-destructive">{data.error}</p>}

      {comparison && snapshot && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {/* Tonstakers column */}
          <div className={cn("hud-card flex flex-col justify-between space-y-2 p-3", comparison.winner === "tonstakers" && "ring-1 ring-neon-green")}>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1 text-xs font-black text-foreground">
                  <Landmark className="h-3.5 w-3.5 text-neon-green" /> Tonstakers
                </span>
                <span className="hud-chip text-[9px] text-neon-green">
                  {snapshot.tonstakers.source === "live" ? "LIVE" : "~REF"} {fmtApy(comparison.tonstakers.apyPct)}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">Liquid TON validator staking (tsTON)</p>
            </div>
            <dl className="space-y-1 border-t border-border pt-2 text-[11px]">
              <Row label="Daily est." value={fmtGram(comparison.tonstakers.dailyGram)} />
              <Row label="30d est." value={fmtGram(comparison.tonstakers.monthlyGram)} />
              <Row label="Yearly est." value={fmtGram(comparison.tonstakers.yearlyGram)} tone="text-neon-green" />
            </dl>
            {onSelectStake && (
              <button type="button" onClick={() => { hapticSelect(); onSelectStake(); }} className="hud-chip min-h-9 w-full justify-center text-[10px] font-black uppercase text-neon-green">
                Open Tonstakers pool
              </button>
            )}
          </div>

          {/* $LOCKET reflection column */}
          <div className={cn("hud-card flex flex-col justify-between space-y-2 p-3", comparison.winner === "locket" && "ring-1 ring-neon-cyan")}>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1 text-xs font-black text-foreground">
                  <Atom className="h-3.5 w-3.5 text-neon-cyan" /> $LOCKET 3%
                </span>
                <span className={cn("hud-chip text-[9px]", comparison.locket.apyPct !== null ? "text-neon-cyan" : "text-muted-foreground")}>
                  {comparison.locket.apyPct !== null ? `LIVE ${fmtApy(comparison.locket.apyPct)}` : "FEED —"}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">3% tx tax paid directly in GRAM</p>
            </div>
            <dl className="space-y-1 border-t border-border pt-2 text-[11px]">
              <Row label="Daily est." value={fmtGram(comparison.locket.dailyGram)} />
              <Row label="30d est." value={fmtGram(comparison.locket.monthlyGram)} />
              <Row label="Yearly est." value={fmtGram(comparison.locket.yearlyGram)} tone="text-neon-cyan" />
            </dl>
            <div className="flex items-center justify-between gap-1 border-t border-border pt-1.5 text-[9px] text-muted-foreground">
              <span>24h vol: <b className="font-mono text-foreground">{snapshot.locket.source === "live" ? fmtUsdShort(snapshot.locket.volume24hUsd) : "—"}</b></span>
              <span>Pool/d: <b className="font-mono text-neon-cyan">{snapshot.locket.source === "live" ? fmtGram(comparison.locket.poolDailyReflectionsGram) : "—"}</b></span>
            </div>
          </div>
        </div>
      )}

      {comparison && snapshot && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-[10px] text-muted-foreground">
          <span>
            {comparison.locket.breakevenVolume24hUsd !== null
              ? `Breakeven 24h vol to beat Tonstakers: ${fmtUsdShort(comparison.locket.breakevenVolume24hUsd)}`
              : "Live $LOCKET market cap & 24h volume feed needed for GRAM reward rate."}
          </span>
          <a
            href={`https://tonviewer.com/${LOCKET_CONTRACT}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-neon-cyan hover:underline"
          >
            $LOCKET CA <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </section>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("font-mono font-black text-foreground", tone)}>{value}</dd>
    </div>
  );
}