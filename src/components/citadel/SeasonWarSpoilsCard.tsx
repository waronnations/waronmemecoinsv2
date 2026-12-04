// Real-time Season USD₮ War Spoils HUD: displays the active Season USD₮ Vault,
// weekly battle feed, recurring Season Apocalypse rule, and interactive skill-first
// battle score + $LOCKET power multiplier estimator.
import { useMemo, useState } from "react";
import { Coins, Flame, Lock, Shield, Swords, Target } from "lucide-react";
import { useWarRoom } from "@/hooks/use-war-room";
import {
  CITADEL_GOVERNANCE,
  computeBattleScore,
  computeSeasonWarSpoils,
  locketPowerMultiplier,
} from "@/lib/citadel/war-spoils";
import { cn } from "@/lib/utils";

const fmtUsdt = (n: number) =>
  `${n.toLocaleString(undefined, { maximumFractionDigits: n < 100 ? 2 : 0 })} USD₮`;

export function SeasonWarSpoilsCard({
  battlesWon = 0,
  wardsDefended = 0,
  raids = 0,
  missions = 0,
  locketHeld = 0,
  compact = false,
}: {
  battlesWon?: number;
  wardsDefended?: number;
  raids?: number;
  missions?: number;
  locketHeld?: number;
  compact?: boolean;
}) {
  const { data } = useWarRoom();
  const seasonVaultUsdt = data?.potUsdt ?? 0;
  const [simLocket, setSimLocket] = useState<string>(locketHeld > 0 ? String(locketHeld) : "0");

  const parsedLocket = Number(simLocket);
  const effectiveLocket = Number.isFinite(parsedLocket) && parsedLocket > 0 ? parsedLocket : 0;

  const record = useMemo(
    () => ({ battlesWon, wardsDefended, raids, missions }),
    [battlesWon, wardsDefended, raids, missions],
  );
  const myBattleScore = useMemo(() => computeBattleScore(record), [record]);
  const multiplier = useMemo(() => locketPowerMultiplier(effectiveLocket), [effectiveLocket]);

  // Real-time projection against active field baseline when the player has battle actions.
  const projection = useMemo(() => {
    const activePlayers = Math.max(1, data?.arena?.length ?? 20);
    const fieldBaseline = {
      id: "field",
      record: { battlesWon: activePlayers * 2, wardsDefended: activePlayers, raids: activePlayers * 2, missions: activePlayers * 2 },
      locketBalance: 500,
    };
    const [me] = computeSeasonWarSpoils(seasonVaultUsdt, [
      { id: "me", record, locketBalance: effectiveLocket },
      fieldBaseline,
    ]);
    return me!;
  }, [seasonVaultUsdt, data?.arena?.length, record, effectiveLocket]);

  return (
    <section className="holo-panel space-y-3 p-3.5" aria-label="Season USD₮ War Spoils">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="hud-title flex items-center gap-1.5 text-sm">
            <Coins className="h-4 w-4 shrink-0 text-neon-green" /> Season USD₮ War Spoils
          </h3>
          <p className="text-[10px] text-muted-foreground">
            Weekly battles feed this season&apos;s USD₮ vault. Apocalypse splits only this season&apos;s vault, then a new season begins.
          </p>
        </div>
        <span className="hud-chip shrink-0 text-[9px] text-neon-cyan">
          <Lock className="mr-1 inline h-2.5 w-2.5" /> {CITADEL_GOVERNANCE.timelockHours}h Multisig
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="hud-card p-2.5">
          <div className="hud-label text-[9px]">Season USD₮ vault</div>
          <div className="mt-0.5 truncate font-mono text-base font-black text-neon-green">{fmtUsdt(seasonVaultUsdt)}</div>
        </div>
        <div className="hud-card p-2.5">
          <div className="hud-label text-[9px]">Your live spoils est.</div>
          <div className={cn("mt-0.5 truncate font-mono text-base font-black", projection.projectedUsdt > 0 ? "neon-text-gold" : "text-muted-foreground")}>
            {fmtUsdt(projection.projectedUsdt)}
          </div>
        </div>
        <div className="hud-card p-2.5">
          <div className="hud-label text-[9px]">Battle score</div>
          <div className="mt-0.5 truncate font-mono text-base font-black text-neon-cyan">{myBattleScore.toLocaleString()}</div>
        </div>
        <div className="hud-card p-2.5">
          <div className="hud-label text-[9px]">$LOCKET multiplier</div>
          <div className="mt-0.5 truncate font-mono text-base font-black text-foreground">{multiplier.toFixed(2)}×</div>
        </div>
      </div>

      {!compact && (
        <>
          <div className="grid grid-cols-4 gap-1.5 text-center">
            <div className="hud-card p-1.5">
              <Swords className="mx-auto h-3 w-3 text-neon-cyan" />
              <div className="mt-0.5 font-mono text-xs font-black text-foreground">{battlesWon}</div>
              <div className="text-[9px] text-muted-foreground">Wins</div>
            </div>
            <div className="hud-card p-1.5">
              <Shield className="mx-auto h-3 w-3 text-neon-green" />
              <div className="mt-0.5 font-mono text-xs font-black text-foreground">{wardsDefended}</div>
              <div className="text-[9px] text-muted-foreground">Wards</div>
            </div>
            <div className="hud-card p-1.5">
              <Flame className="mx-auto h-3 w-3 text-neon-amber" />
              <div className="mt-0.5 font-mono text-xs font-black text-foreground">{raids}</div>
              <div className="text-[9px] text-muted-foreground">Raids</div>
            </div>
            <div className="hud-card p-1.5">
              <Target className="mx-auto h-3 w-3 text-neon-cyan" />
              <div className="mt-0.5 font-mono text-xs font-black text-foreground">{missions}</div>
              <div className="text-[9px] text-muted-foreground">Missions</div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary/40 px-2.5 py-2">
            <label htmlFor="citadel-locket-sim" className="text-[10px] font-bold text-muted-foreground">
              Simulate $LOCKET power multiplier (cap 2.50×)
            </label>
            <input
              id="citadel-locket-sim"
              inputMode="decimal"
              value={simLocket}
              onChange={(e) => setSimLocket(e.target.value.replace(/[^0-9.]/g, "").slice(0, 10))}
              className="hud-input h-8 w-28 text-right font-mono text-xs font-black"
              aria-label="Simulated $LOCKET balance"
            />
          </div>
        </>
      )}

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        <b className="text-foreground">Skill-first season prizes:</b> war spoils are earned through battles won, wards defended, raids, and missions. $LOCKET multiplies active battle score only — holding with zero battles earns 0 USD₮. Splits run via Locket Citadel contract rules (timelocked multisig). Season length: configurable per campaign.
      </p>
    </section>
  );
}