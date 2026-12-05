import { useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Coins, Lock, Swords } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { CITADEL_GOVERNANCE, locketPowerMultiplier } from "@/lib/citadel/war-spoils";
import type { CitadelPayoutEvidence, CitadelSeasonEvidence } from "@/lib/citadel/season-presentation";
import { TickingAmount } from "./TickingAmount";
import { SeasonRewardMoments } from "./SeasonRewardMoments";

/** No Arena pot, invented opponents, or Glory-to-win conversions are season evidence. */
export function SeasonWarSpoilsCard({
  locketHeld = 0, compact = false, season = null, payout = null, onFight,
}: {
  locketHeld?: number;
  compact?: boolean;
  season?: CitadelSeasonEvidence | null;
  payout?: CitadelPayoutEvidence | null;
  onFight?: () => void;
}) {
  const inputId = useId();
  const [simLocket, setSimLocket] = useState(String(locketHeld));
  const parsed = Number(simLocket);
  const multiplier = locketPowerMultiplier(Number.isFinite(parsed) && parsed > 0 ? parsed : 0);
  const active = Boolean(season && season.battleScore > 0);
  const fight = onFight
    ? <ActionButton className="cta-deploy min-h-12 w-full text-sm" onClick={onFight}><Swords className="h-4 w-4" /> Find your first battle</ActionButton>
    : <Link to="/war" className="cta-deploy inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold"><Swords className="h-4 w-4" /> Enter the battlefield</Link>;

  return <section className="holo-panel relative space-y-4 p-4 sm:p-5" aria-label="Season USD₮ War Spoils">
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
      <h3 className="hud-title min-w-0 text-base leading-snug"><Coins className="mr-1.5 inline h-4 w-4 text-gold" /> Season War Spoils</h3>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-neon-cyan"><Lock className="h-3.5 w-3.5" /> {CITADEL_GOVERNANCE.timelockHours}h</span>
    </header>

    <div className="spoils-hero relative border-b border-gold/25 pb-5 pt-2">
      <p className="text-sm font-bold text-muted-foreground">{active ? "Your projected season share" : "Your next victory starts here"}</p>
      <div className="mt-2 flex min-w-0 items-baseline gap-2">
        <TickingAmount value={season ? season.projectedUsdt : null} className="spoils-hero-number min-w-0 neon-text-gold" />
        <span className="shrink-0 font-mono text-xl font-black text-gold">USD₮</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{season ? "Verified season projection · not a paid balance" : "Your live share awaits verified season data"}</p>
      {!active && <div className="mt-4 space-y-3">
        <p className="text-sm leading-relaxed text-foreground">Win your first battle to earn a share of {season ? <strong className="neon-text-gold">{season.vaultUsdt.toLocaleString()} USD₮</strong> : "the Season USD₮ vault"}.</p>
        {fight}
      </div>}
    </div>

    <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
      <div className="col-span-2 min-w-0 sm:col-span-1">
        <dt className="text-xs font-bold text-muted-foreground">Season vault</dt>
        <dd className="mt-1 font-mono text-lg font-black text-gold"><TickingAmount value={season?.vaultUsdt ?? null} /> USD₮</dd>
        <p className="text-xs text-muted-foreground">{season ? "Verified pool" : "Live feed pending"}</p>
      </div>
      <div className="min-w-0">
        <dt className="text-xs font-bold text-muted-foreground">Battle score</dt>
        <dd className="mt-1 font-mono text-xl font-black text-neon-cyan">{season?.battleScore.toLocaleString() ?? "—"}</dd>
        <p className="text-xs text-muted-foreground">{season ? `${season.battlesWon} wins recorded` : "Record not connected"}</p>
      </div>
      <div className="min-w-0">
        <dt className="text-xs font-bold text-muted-foreground">$LOCKET power</dt>
        <dd className="mt-1 font-mono text-xl font-black text-foreground">{season ? `${season.multiplier.toFixed(2)}×` : "—"}</dd>
        <p className="text-xs text-muted-foreground">Active score only</p>
      </div>
    </dl>

    {!compact && <details className="border-t border-border pt-3">
      <summary className="cursor-pointer text-sm font-bold text-neon-cyan">Explore $LOCKET power</summary>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <label htmlFor={inputId} className="min-w-0 text-sm text-muted-foreground">Preview balance · capped at 2.50×</label>
        <input id={inputId} inputMode="decimal" value={simLocket} onChange={(e) => setSimLocket(e.target.value.replace(/[^0-9.]/g, "").slice(0, 10))} className="hud-input h-11 w-24 text-right font-mono text-sm" aria-label="Simulated $LOCKET balance" />
      </div>
      <p className="mt-2 text-sm text-foreground">Power preview: <b className="text-neon-cyan">{multiplier.toFixed(2)}×</b></p>
      <p className="mt-1 text-xs text-muted-foreground">Preview only. This does not change your balance or season share.</p>
    </details>}
    <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">Battle actions earn war spoils. $LOCKET boosts active score; holding alone earns 0 USD₮. Only a confirmed Apocalypse settlement becomes a payout.</p>
    <SeasonRewardMoments season={season} payout={payout} />
  </section>;
}
