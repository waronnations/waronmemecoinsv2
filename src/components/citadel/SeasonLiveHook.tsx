import { useEffect, useState } from "react";
import { Clock3, Radio } from "lucide-react";
import { useWarRoom } from "@/hooks/use-war-room";
import { countdownLabel, type CitadelSeasonEvidence } from "@/lib/citadel/season-presentation";
import { TickingAmount } from "./TickingAmount";

export function SeasonLiveHook({ season = null }: { season?: CitadelSeasonEvidence | null }) {
  const { data } = useWarRoom();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);
  // The public snapshot's Arena pool is not a Citadel season balance.
  const campaignEnd = data?.timer && data.timer.msLeft > 0 ? data.generatedAt + data.timer.msLeft : null;
  return <div className="intro-live-hook grid grid-cols-1 gap-3 border-y border-neon-cyan/25 py-3 sm:grid-cols-2 sm:gap-5" aria-label="Season prize and Apocalypse countdown">
    <div className="min-w-0">
      <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-muted-foreground"><Radio className="h-3.5 w-3.5 text-neon-cyan" /> Season USD₮ War Spoils</p>
      <div className="mt-1 font-mono text-2xl font-black neon-text-gold"><TickingAmount value={season?.vaultUsdt ?? null} /> <span className="text-sm">USD₮</span></div>
      <p className="text-xs text-muted-foreground">{season ? "Verified season vault" : "Season balance awaiting live feed"}</p>
    </div>
    <div className="min-w-0">
      <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-muted-foreground"><Clock3 className="h-3.5 w-3.5 text-neon-cyan" /> Apocalypse countdown</p>
      <p className="mt-1 font-mono text-lg font-black tabular-nums text-neon-cyan">{countdownLabel(season?.endsAt ?? campaignEnd, now)}</p>
      <p className="text-xs text-muted-foreground">{season?.endsAt ? "Season finale" : "Campaign clock · season date pending"}</p>
    </div>
  </div>;
}