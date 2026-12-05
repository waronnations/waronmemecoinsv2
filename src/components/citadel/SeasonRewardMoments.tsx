import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Coins, Trophy } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { TacticalModal, tacticalFeedback } from "@/components/ui/TacticalModal";
import { confirmedSpoilsDelta, isConfirmedPayout, type CitadelPayoutEvidence, type CitadelSeasonEvidence } from "@/lib/citadel/season-presentation";
import { TickingAmount } from "./TickingAmount";

/** Only verified observations can trigger these moments; estimates never do. */
export function SeasonRewardMoments({ season, payout = null }: { season: CitadelSeasonEvidence | null; payout?: CitadelPayoutEvidence | null }) {
  const reduced = useReducedMotion();
  const previous = useRef<CitadelSeasonEvidence | null>(null);
  const [burst, setBurst] = useState<{ amount: number; key: number } | null>(null);
  const [reveal, setReveal] = useState(false);
  useEffect(() => {
    const delta = confirmedSpoilsDelta(previous.current, season);
    if (!previous.current || !season || previous.current.seasonId !== season.seasonId || season.observedAt > previous.current.observedAt) previous.current = season;
    if (!delta) return;
    setBurst({ amount: delta, key: season?.observedAt ?? 0 });
    tacticalFeedback("reward", "success");
  }, [season]);
  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(null), 2400);
    return () => window.clearTimeout(timer);
  }, [burst]);
  useEffect(() => {
    if (!payout || !isConfirmedPayout(payout)) { setReveal(false); return; }
    const key = `won:citadel:payout:${payout.seasonId}:${payout.transactionHash}`;
    try {
      if (window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, "1");
    } catch { /* The receipt is still shown when storage is unavailable. */ }
    setReveal(true);
  }, [payout?.seasonId, payout?.transactionHash, payout?.status, payout?.amountUsdt]);
  return <>
    <AnimatePresence>{burst && <motion.div key={burst.key} role="status" className="spoils-burst pointer-events-none absolute inset-x-0 top-16 z-20 text-center" initial={{ opacity: 0, y: reduced ? 0 : 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -30 }}>
      {!reduced && Array.from({ length: 10 }, (_, i) => <motion.span key={i} className="absolute left-1/2 top-1/2 text-gold" initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(i * Math.PI / 5) * 110, y: Math.sin(i * Math.PI / 5) * 80 - 30, opacity: 0, rotate: 180 }} transition={{ duration: 1.2 }}><Coins className="h-4 w-4" /></motion.span>)}
      <span className="inline-block border border-gold/50 bg-background px-4 py-2 font-mono text-xl font-black neon-text-gold">+{burst.amount.toFixed(2)} USD₮</span>
      <p className="mt-1 text-xs text-foreground">Projected share increased · not paid yet</p>
    </motion.div>}</AnimatePresence>
    <TacticalModal open={reveal && isConfirmedPayout(payout)} onClose={() => setReveal(false)} title="Apocalypse settled" badge="Confirmed season payout" tone="amber" layer="max" align="center" sound="victory" hapticOnOpen="success" className="apocalypse-reveal" footer={<ActionButton className="cta-deploy w-full" onClick={() => setReveal(false)}>Enter the next season</ActionButton>}>
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center">
        <Trophy className="h-20 w-20 text-gold" />
        <p className="text-sm font-bold uppercase text-muted-foreground">Your rewards earned</p>
        <div className="spoils-hero-number neon-text-gold"><TickingAmount value={payout?.amountUsdt ?? null} /><span className="mt-2 block text-xl">USD₮</span></div>
        <p className="text-sm text-foreground">Season {payout?.seasonId} · payout confirmed</p>
        <p className="max-w-sm break-all font-mono text-xs text-muted-foreground">Transaction: {payout?.transactionHash}</p>
      </div>
    </TacticalModal>
  </>;
}