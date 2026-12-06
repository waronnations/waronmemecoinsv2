import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Crosshair, Flame, Shield, Radio, Swords, Users, Gift, RotateCcw, Share2, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TacticalModal } from "@/components/ui/TacticalModal";
import { CachedTokenImage } from "@/components/ui/CachedTokenImage";
import { TokenDetailModal } from "@/components/market/TokenDetailModal";
import { useActiveCalls } from "@/hooks/use-active-calls";
import { useCachedQuery } from "@/lib/cache/use-cached";
import { getArmyCatalogFn, getMyMergeBattleFn, enlistMergeArmyFn, mergeBattleActionFn, getMergeOverviewFn } from "@/lib/merge-war/battle.functions";
import { applyFieldAction, battleWeek, fieldMomentum, newField, radiationRing, soldierRank, tileLost, CONTRIBUTION_CAP, type ArmyCoin, type Field, type FieldAction } from "@/lib/merge-war/engine";
import { SquadPanel } from "@/components/merge-war/SquadPanel";
import { LOCKET_MASTER } from "@/lib/reactor/locket";
import { swapAssets } from "@/lib/dex/coffeeswap";
import { countdown } from "@/lib/syndicate/hud";
import { playMerge, playHeavyImpact, playVictoryFanfare, playClick } from "@/lib/sounds";
import { haptic, shareUrl } from "@/lib/telegram";
import { GAME_LINK } from "@/lib/share";
import type { GameState } from "@/lib/game/types";
import type { BattleSession } from "@/lib/merge-war/engine";
import { cn } from "@/lib/utils";

const offlineCoins: ArmyCoin[] = [
  { master: LOCKET_MASTER, symbol: "LOCKET", name: "Living Locket", image: null },
  ...swapAssets().filter(a => a.key !== "ton" && a.address).map(a => ({ master: a.address ?? "", symbol: a.symbol, name: a.name, image: null })),
].map(c => ({ ...c, priceUsd: 0, liquidityUsd: 0, volume24hUsd: 0, rank: 0, tier: "frontline", change24h: null, volumeX: 0 }));

export function BattlefieldTab({ state, authenticated = false, onRewardClaimed, onHighStakes }: { state?: GameState; authenticated?: boolean; onRewardClaimed?: () => void | Promise<void>; onHighStakes?: () => void }) {
  void state;
  const getCatalog = useServerFn(getArmyCatalogFn), getMine = useServerFn(getMyMergeBattleFn), enlist = useServerFn(enlistMergeArmyFn), act = useServerFn(mergeBattleActionFn), getOverview = useServerFn(getMergeOverviewFn);
  const catalogQuery = useCachedQuery("mergewar:catalog", 5 * 60_000, () => getCatalog(), { refreshMs: 5 * 60_000 });
  const overview = useCachedQuery("mergewar:overview", 15_000, () => getOverview(), { refreshMs: 30_000 });
  const { byMaster: calls } = useActiveCalls();
  const [live, setLive] = useState<BattleSession | null>(null);
  const [practice, setPractice] = useState<Field | null>(null);
  const [practiceCatalog, setPracticeCatalog] = useState<ArmyCoin[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(!authenticated);
  const [openArmy, setOpenArmy] = useState(false);
  const [openSquad, setOpenSquad] = useState(false);
  const [intelIndex, setIntelIndex] = useState<number | null>(null);
  const [intel, setIntel] = useState<ArmyCoin | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [feedback, setFeedback] = useState("Hold the field. Make your coin the last one standing.");
  const [celebrate, setCelebrate] = useState(false);
  const drag = useRef<{ index: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const field = live?.field ?? practice;
  const catalog = live?.catalog ?? practiceCatalog ?? (catalogQuery.data?.coins.length ? catalogQuery.data.coins : offlineCoins);
  const army = catalog.find(c => c.master === field?.army);
  const week = battleWeek(now || Date.now());
  const ring = radiationRing(now || Date.now(), week.startsAt);
  const momentum = fieldMomentum(army);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!authenticated) { setReady(true); return; }
    let gone = false;
    getMine().then(s => { if (!gone) { setLive(s); setReady(true); } }).catch(() => { if (!gone) { setReady(true); setFeedback("Telegram battle uplink unavailable. Practice remains free."); } });
    return () => { gone = true; };
  }, [authenticated, getMine]);
  useEffect(() => {
    if (authenticated) return;
    try {
      const raw = localStorage.getItem("won:mergewar:practice");
      if (raw) { const s = JSON.parse(raw) as { field: Field; catalog: ArmyCoin[]; week: number }; if (s.week === battleWeek(Date.now()).startsAt && s.field.tiles?.length === 100 && s.catalog?.length && s.catalog.some(c => c.master === s.field.army)) { setPractice(s.field); setPracticeCatalog(s.catalog); } }
    } catch { /* blocked storage */ }
  }, [authenticated]);
  useEffect(() => {
    if (!practice || !practiceCatalog) return;
    try { localStorage.setItem("won:mergewar:practice", JSON.stringify({ field: practice, catalog: practiceCatalog, week: battleWeek(Date.now()).startsAt })); } catch { /* blocked storage */ }
  }, [practice, practiceCatalog]);
  useEffect(() => {
    if (!field || field.ring >= ring || busy) return;
    if (live) {
      setBusy(true);
      act({ data: { id: live.id, revision: live.revision, action: { type: "tick" } } }).then(r => { if (r.session) setLive(r.session); }).catch(() => setFeedback("Radiation sync pending")).finally(() => setBusy(false));
    } else setPractice(applyFieldAction(field, { type: "tick" }, catalog, ring).field);
  }, [ring, field, catalog, live, act, busy]);

  async function chooseArmy(coin: ArmyCoin) {
    if (busy) return;
    if (field && field.army !== coin.master) { await action({ type: "switch", army: coin.master }); setOpenArmy(false); return; }
    setBusy(true);
    try {
      if (authenticated) { const s = await enlist({ data: { master: coin.master } }); setLive(s); setPractice(null); }
      else { setPracticeCatalog(catalog); setPractice(newField(coin.master, catalog, ring)); }
      setOpenArmy(false); playClick(); haptic("medium");
    } catch { toast.error("Could not enlist. Try again from Telegram."); }
    finally { setBusy(false); }
  }
  async function action(input: FieldAction) {
    if (!field || busy) return;
    const result = applyFieldAction(field, input, catalog, ring);
    if (result.error) { toast.message(result.error); return; }
    setSelected(null);
    setBusy(true);
    try {
      let awarded = 0;
      if (live) {
        const response = await act({ data: { id: live.id, revision: live.revision, action: input } });
        if (response.session) setLive(response.session);
        if (response.error) { toast.message(response.error); return; }
        awarded = response.glory;
      } else setPractice(result.field);
      if (result.kind === "merge") { playMerge(result.tier); haptic("light"); setFeedback(result.artillery ? "ARTILLERY • adjacent enemy positions cleared" : `Tier ${result.tier} • +${live && !live.deserter ? result.points : 0} army score${live ? "" : " · practice"}`); }
      if (result.artillery) { playHeavyImpact(); haptic("heavy"); }
      if (result.kind === "absorb") { playHeavyImpact(); haptic("medium"); setFeedback(`Enemy position taken • ${momentum.fieldLabel}`); }
      if (result.kind === "spawn") { playClick(); setFeedback(momentum.fieldStatus === "wounded" ? "Wounded reinforcements • two units deployed free" : "Reinforcement deployed • free"); }
      if (result.kind === "switch") setFeedback("DESERTER • weekly contribution wiped; no rewards this week");
      if (result.field.status === "won" && field.status !== "won") { setCelebrate(true); playVictoryFanfare(); setFeedback(awarded ? `VICTORY • +${awarded} Glory • +1 unit pack` : "FIELD WON • practice victory; no wallet rewards"); if (awarded) await onRewardClaimed?.(); }
      void overview.refresh();
    } catch { toast.error("Action not saved. Your board has not changed."); }
    finally { setBusy(false); }
  }
  function tileClick(index: number) {
    if (suppressClick.current) { suppressClick.current = false; return; }
    if (selected !== null && index !== selected) { void action({ type: "move", from: selected, to: index }); return; }
    const unit = field?.tiles[index];
    const coin = catalog.find(c => c.master === unit?.master);
    if (coin) { setIntelIndex(index); setIntel(coin); }
  }
  const standings = overview.data?.standings ?? [];
  return (
    <section className="merge-war-section space-y-4" aria-label="Merge Battlefield">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="flex items-center gap-2 text-xs font-mono text-neon-cyan"><Radio className="h-3 w-3" /> {live ? "TELEGRAM CAMPAIGN" : "FREE PRACTICE"}</div><h1 className="mt-1 text-2xl font-black uppercase">Memecoin Battlefield</h1><p className="mt-1 text-sm text-muted-foreground">Small armies. Real coins. One surviving banner.</p></div>
        <div className="text-right"><div className="text-xs text-muted-foreground">Monday battle close</div><div className="font-mono text-sm font-bold text-neon-cyan">{now ? countdown(week.endsAt-now) : "Syncing clock"}</div></div>
      </header>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="hud-chip"><Shield className="mr-1 inline h-3 w-3" /> Instant · free merges</span>
        <span className="hud-chip text-hazard-amber"><Flame className="mr-1 inline h-3 w-3" /> Radiation {field?.ring ?? ring}/5</span>
        <span className="hud-chip text-neon-amber">{live?.deserter ? "Deserter" : soldierRank(live?.contribution ?? 0)}</span>
      </div>
      {!field ? (
        <div className="merge-enlist py-8 text-center">
          <Crosshair className="mx-auto mb-4 h-10 w-10 text-neon-cyan" />
          <h2 className="text-xl font-black uppercase">Choose your army</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Free skirmishes feed a shared weekly campaign. No wallet needed to play.</p>
          <div className="mx-auto mt-6 grid max-w-xl grid-cols-4 gap-3">{catalog.map(c => <Button key={c.master} variant="ghost" disabled={busy || !ready} onClick={() => void chooseArmy(c)} className="army-choice h-auto min-h-24 flex-col whitespace-normal border border-border p-2"><CachedTokenImage src={c.image} master={c.master} symbol={c.symbol} className="h-9 w-9 rounded-full" /><span className="w-full truncate text-xs font-bold">${c.symbol}</span><span className="text-[11px] text-muted-foreground">{fieldMomentum(c).fieldLabel}</span></Button>)}</div>
          {catalogQuery.data?.error && <p className="mt-4 text-xs text-muted-foreground">Market offline · known coins only · modifiers neutral</p>}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
          <div className="min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" onClick={() => setOpenArmy(true)} className="h-auto min-h-11 gap-2 px-0"><CachedTokenImage src={army?.image} master={army?.master} symbol={army?.symbol ?? "Army"} className="h-8 w-8 rounded-full" /><div className="text-left"><b className="block text-sm">${army?.symbol}</b><span className="text-xs text-muted-foreground">{momentum.fieldLabel} · T{Math.max(1, ...field.tiles.filter(u => u?.master === field.army).map(u => u?.tier ?? 1))}</span></div></Button>
              <Button variant="outline" onClick={() => setOpenSquad(true)}><Users /> Squad</Button>
            </div>
            <div className={cn("merge-field", busy && "merge-field-pending")} role="group" aria-label="10 by 10 battlefield" onPointerUp={e => {
              const start = drag.current; drag.current = null;
              if (!start || Math.hypot(e.clientX-start.x, e.clientY-start.y) < 8) return;
              suppressClick.current = true;
              const target = document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>("[data-field-index]");
              if (target?.dataset['fieldIndex']) void action({ type: "move", from: start.index, to: Number(target.dataset['fieldIndex']) });
            }} onPointerCancel={() => { drag.current = null; }}>
              {field.tiles.map((unit,index) => {
                const coin = catalog.find(c => c.master === unit?.master);
                const lost = tileLost(index, field.ring);
                return <Button key={index} variant="ghost" disabled={busy || lost} data-field-index={index} aria-label={lost ? `Tile ${index+1} irradiated` : unit ? `${coin?.symbol ?? "Coin"} tier ${unit.tier} tile ${index+1}` : `Empty tile ${index+1}`} aria-pressed={selected === index} title={lost ? "Radiation" : coin ? `${coin.symbol} · Tier ${unit?.tier}` : "Safe tile"} className={cn("merge-tile", lost && "merge-tile-lost", unit?.master === field.army && "merge-tile-own", unit && unit.master !== field.army && "merge-tile-rival", selected === index && "merge-tile-selected", index % 7 === 0 && "merge-tile-terrain")} onPointerDown={e => { if (unit?.master === field.army) drag.current = { index, x:e.clientX, y:e.clientY }; }} onClick={() => tileClick(index)}>
                  {!lost && coin && unit ? <><CachedTokenImage src={coin.image} master={coin.master} symbol={coin.symbol} className="merge-unit-logo" /><span className="merge-unit-tier">{unit.tier}</span>{unit.master === field.army && <span className="merge-unit-banner" />}</> : lost ? <span className="merge-radiation-mark">×</span> : null}
                </Button>;
              })}
            </div>
            <div className="min-h-10 text-center text-xs font-mono text-neon-cyan" role="status" aria-live="polite">{selected !== null ? "Destination selected next • merge equal tiers or absorb a neighboring rival" : feedback}</div>
            <div className="grid grid-cols-2 gap-2">
              <Button disabled={busy || field.status !== "active"} onClick={() => void action({ type: "spawn" })} className="cta-deploy h-12"><Crosshair /> Reinforce free</Button>
              <Button disabled={busy} variant="outline" onClick={() => void action({ type: "restart" })} className="h-12"><RotateCcw /> New skirmish</Button>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground"><span>Artillery chain {field.streak}/3</span><span>{field.merges} merges · {field.absorbed} absorbed</span></div>
            {onHighStakes ? <Button variant="ghost" className="w-full text-neon-cyan" onClick={onHighStakes}>Real-wallet Coin War <ArrowUpRight /></Button> : <Button variant="ghost" asChild className="w-full text-neon-cyan"><Link to="/war">Real-wallet Coin War <ArrowUpRight /></Link></Button>}
          </div>
          <aside className="space-y-4">
            <div className="border-b border-border pb-4"><p className="text-xs text-muted-foreground">Your weekly contribution</p><p className="mt-1 text-3xl font-black text-neon-cyan">{live?.contribution ?? 0}<span className="ml-2 text-sm text-muted-foreground">/{CONTRIBUTION_CAP}</span></p><div className="mt-2 flex justify-between text-xs"><span>{live ? `${live.wins} campaign wins` : "Practice · no campaign points"}</span><span className="text-neon-amber">{live?.freePacks ?? 0} unit packs</span></div></div>
            <div><h3 className="hud-title mb-3 flex items-center gap-2 text-sm"><Swords className="h-4 w-4" /> Army standings</h3>{standings.length ? standings.slice(0,6).map((s,i) => <div key={s.master} className="flex justify-between border-b border-border py-2 text-sm"><span><b className="mr-2 text-muted-foreground">{i+1}</b>${s.symbol}</span><b className="text-neon-cyan">{s.score}</b></div>) : <p className="text-sm text-muted-foreground">{overview.data?.available ? "No enlisted armies yet." : "Standings uplink pending."}</p>}<p className="mt-2 text-xs text-muted-foreground">Verified free-play contributions. Real-swap and raid scoring pending.</p></div>
            <div><h3 className="hud-title mb-2 flex items-center gap-2 text-sm"><Radio className="h-4 w-4" /> Live merge feed</h3><div className="space-y-2">{overview.data?.feed.length ? overview.data.feed.slice(0,5).map((e,i) => <p key={`${e.at}-${i}`} className="text-xs"><span className="text-neon-cyan">${e.symbol}</span> {e.action === "merge" ? `merged to T${e.tier}` : e.action === "victory" ? "held the field" : e.action} <span className="text-muted-foreground">· {Math.max(0,Math.floor((now-e.at)/60000))}m</span></p>) : <p className="text-xs text-muted-foreground">Waiting for confirmed player actions.</p>}</div></div>
          </aside>
        </div>
      )}
      <TacticalModal open={openArmy} onClose={() => setOpenArmy(false)} title="Enlistment" subtitle="One army per weekly battle" tone="cyan">
        {live && <p className="mb-4 text-sm text-destructive">Switching now marks you a Deserter, wipes this week's contribution and forfeits this week's rewards. Switch freely after Monday's reset.</p>}
        <div className="grid grid-cols-3 gap-2">{catalog.map(c => <Button key={c.master} disabled={busy || c.master === field?.army} variant="outline" className="h-auto min-h-24 flex-col whitespace-normal" onClick={() => void chooseArmy(c)}><CachedTokenImage src={c.image} master={c.master} symbol={c.symbol} className="h-8 w-8 rounded-full" /><span className="w-full truncate">${c.symbol}</span></Button>)}</div>
      </TacticalModal>
      <TacticalModal open={openSquad} onClose={() => setOpenSquad(false)} title={`$${army?.symbol ?? "Coin"} squad`} subtitle="Battlefield army" tone="cyan">
        <SquadPanel master={army?.master ?? ""} symbol={army?.symbol ?? ""} live={!!live && !live.deserter} score={live?.contribution ?? 0} />
      </TacticalModal>
      <TokenDetailModal coin={intel} owned={intel?.master === field?.army} call={intel ? calls.get(intel.master) : undefined} onClose={() => setIntel(null)} onCommand={intel && intel.master === field?.army ? () => { if (intelIndex !== null) setSelected(intelIndex); setIntel(null); } : undefined} />
      <TacticalModal open={celebrate} onClose={() => setCelebrate(false)} title="FIELD VICTORY" subtitle={live ? "Verified skirmish result" : "Practice result"} tone="cyan">
        <div className="py-8 text-center"><CachedTokenImage src={army?.image} master={army?.master} symbol={army?.symbol ?? "Coin"} className="mx-auto h-20 w-20 rounded-full" /><p className="mt-5 text-3xl font-black">${army?.symbol} holds the field</p><p className="mt-3 text-sm text-muted-foreground">{live && !live.deserter ? "Campaign Glory and free unit packs are recorded by the game. Winning-coin wallet airdrops await funded settlement." : "Free practice victory · no token or Glory payout."}</p><Button className="cta-gold mt-6 h-12 w-full" onClick={() => shareUrl(GAME_LINK, `$${army?.symbol} held my battlefield in War On Memecoins. ${field?.merges ?? 0} merges. Not financial advice.`)}><Share2 /> Share victory</Button></div>
      </TacticalModal>
    </section>
  );
}
