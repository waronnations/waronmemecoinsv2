import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Flame, Shield, Wallet, RefreshCw, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TokenDetailModal } from "@/components/market/TokenDetailModal";
import { CachedTokenImage } from "@/components/ui/CachedTokenImage";
import { useCachedQuery } from "@/lib/cache/use-cached";
import { getArmyCatalogFn, getMergeOverviewFn } from "@/lib/merge-war/battle.functions";
import { fieldMomentum, type ArmyCoin } from "@/lib/merge-war/engine";
import { usePayments } from "@/components/payments/PaymentProvider";
import { readWalletHoldings } from "@/lib/profile/wallet-holdings";
import { useActiveCalls } from "@/hooks/use-active-calls";
import { WarCommandDeck, type DeckJump } from "@/components/command/WarCommandDeck";
export function TradingDesk({ onJump }: { onJump: (to: DeckJump) => void }) {
  const get = useServerFn(getArmyCatalogFn), getOverview = useServerFn(getMergeOverviewFn);
  const catalog = useCachedQuery("mergewar:catalog", 5 * 60_000, () => get(), { refreshMs: 5 * 60_000 });
  const overview = useCachedQuery("mergewar:overview", 15_000, () => getOverview(), { refreshMs: 30_000 });
  const { connected, address, connectWallet } = usePayments();
  const wallet = useCachedQuery(connected && address ? `profile:wallet:${address}` : null, 60_000, () => readWalletHoldings(address));
  const currentWallet = wallet.data?.address === address ? wallet.data : null;
  const [open, setOpen] = useState<ArmyCoin | null>(null);
  const { byMaster: calls } = useActiveCalls();
  const coins = catalog.data?.coins ?? [];
  const overheated = coins.filter(c => fieldMomentum(c).fieldStatus === "overheated"), wounded = coins.filter(c => fieldMomentum(c).fieldStatus === "wounded");
  return <section className="space-y-6" aria-label="War Room trading desk"><header><p className="text-xs text-neon-cyan">LIVE TON INTELLIGENCE</p><h1 className="mt-1 text-2xl font-black uppercase">War Room · Trading desk</h1></header>
    <WarCommandDeck onJump={onJump} />
    <section className="border-y border-border py-5"><div className="flex justify-between"><h2 className="hud-title"><Wallet className="h-4 w-4" /> Your deployed capital</h2>{connected && <Button variant="ghost" size="icon" title="Refresh wallet portfolio" aria-label="Refresh wallet portfolio" onClick={() => void wallet.refresh()}><RefreshCw /></Button>}</div>{!connected ? <Button className="cta-deploy mt-3 h-12" onClick={() => void connectWallet()}><Wallet /> Connect TON wallet</Button> : !currentWallet ? <p className="mt-3 text-sm text-muted-foreground">{wallet.error || "Reading on-chain holdings…"}</p> : <div className="mt-3 divide-y divide-border">{currentWallet.holdings.map(h => { const coin = coins.find(c => c.master === h.master || c.symbol === h.symbol); const value = coin && coin.priceUsd > 0 && Number.isFinite(Number(h.amount)) ? Number(h.amount)*coin.priceUsd : null; return <div key={h.master} className="flex items-center justify-between gap-3 py-3 text-sm"><div className="min-w-0"><b className="block truncate">${h.symbol}</b><span className="text-xs text-muted-foreground">{h.amount}</span></div><div className="text-right"><b>{value === null ? "Value unavailable" : `$${value.toFixed(2)}`}</b>{coin && <Button variant="ghost" size="sm" className="mt-1 text-neon-cyan" onClick={() => setOpen(coin)}>Intel / swap</Button>}</div></div>; })}</div>}<p className="mt-3 text-xs text-muted-foreground">Only matched live prices are valued. Unpriced holdings are never counted as zero.</p></section>
    <div className="grid gap-6 md:grid-cols-2">{([{ label: "Overheated", icon: Flame, coins: overheated, tone: "text-hazard-amber" }, { label: "Wounded", icon: Shield, coins: wounded, tone: "text-neon-cyan" }]).map(group => <section key={group.label}><h2 className={`hud-title ${group.tone}`}><group.icon className="h-4 w-4" /> {group.label}</h2><div className="mt-3 space-y-2">{group.coins.length ? group.coins.map(c => <Button key={c.master} variant="ghost" className="h-16 w-full justify-between border-b border-border whitespace-normal px-0" onClick={() => setOpen(c)}><span className="flex min-w-0 items-center gap-3"><CachedTokenImage master={c.master} src={c.image} symbol={c.symbol} className="h-8 w-8 rounded-full" /><b className="truncate">${c.symbol}</b></span><span className={c.change24h !== null && c.change24h < 0 ? "text-destructive" : "text-neon-green"}>{c.change24h !== null ? `${c.change24h >= 0 ? "+" : ""}${c.change24h.toFixed(1)}%` : "—"}</span></Button>) : <p className="text-sm text-muted-foreground">{catalog.loading ? "Scanning tracked armies…" : "No confirmed signal among tracked armies."}</p>}</div></section>)}</div>
    <section className="border-t border-border pt-5"><h2 className="hud-title">Tracked coin armies</h2><div className="mt-3 grid grid-cols-4 gap-2">{coins.map(c => <Button variant="outline" key={c.master} className="h-auto min-h-20 flex-col whitespace-normal px-1" onClick={() => setOpen(c)}><CachedTokenImage src={c.image} master={c.master} symbol={c.symbol} className="h-7 w-7 rounded-full" /><span className="w-full truncate text-xs">${c.symbol}</span></Button>)}</div></section>
    <section className="border-t border-border pt-5"><h2 className="hud-title"><Radio className="h-4 w-4" /> Putya's field briefing</h2><p className="mt-3 text-sm leading-relaxed">{overheated[0] ? `$${overheated[0].symbol} is Overheated. ` : "No confirmed Overheated signal. "}{wounded[0] ? `$${wounded[0].symbol} is Wounded; reinforcements deploy in pairs. ` : "Hold your formation. "}{overview.data?.standings[0] ? `$${overview.data.standings[0].symbol} leads the free-play campaign with ${overview.data.standings[0].score} points.` : "The army campaign is awaiting its first confirmed contribution."}</p><p className="mt-2 text-xs text-muted-foreground">Not financial advice</p></section>
    <TokenDetailModal coin={open} owned={false} call={open ? calls.get(open.master) : undefined} onClose={() => setOpen(null)} />
  </section>;
}
