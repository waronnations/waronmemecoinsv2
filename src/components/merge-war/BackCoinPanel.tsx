import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { quoteArmyCoinFn } from "@/lib/merge-war/trade.functions";
import { useCachedQuery } from "@/lib/cache/use-cached";
export function BackCoinPanel({ master, symbol }: { master: string; symbol: string }) {
  const quote = useServerFn(quoteArmyCoinFn);
  const [amount, setAmount] = useState("1"), [debounced, setDebounced] = useState(1);
  useEffect(() => { const t = setTimeout(() => setDebounced(Number(amount)), 400); return () => clearTimeout(t); }, [amount]);
  const result = useCachedQuery(debounced > 0 && debounced <= 10000 ? `mergewar:quote:${master}:${debounced}` : null, 20_000, () => quote({ data: { master, amount: debounced } }));
  return <section className="border-t border-border pt-4" aria-label="Back coin in app"><h3 className="hud-title text-sm">Back ${symbol} for real</h3><label className="mt-3 block text-xs text-muted-foreground" htmlFor="back-coin-amount">Spend GRAM</label><input id="back-coin-amount" className="hud-input mt-1" type="number" min="0.01" max="10000" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} /><ArrowDown className="mx-auto my-2 h-4 w-4 text-neon-cyan" /><div className="flex items-center justify-between text-sm"><span>Estimated ${symbol}</span><b className="text-neon-cyan">{Number(amount) === debounced && result.data?.quote ? result.data.quote.amountOut.toLocaleString(undefined, { maximumFractionDigits: 5 }) : "—"}</b><Button variant="ghost" size="icon" aria-label="Refresh coin quote" title="Refresh coin quote" onClick={() => void result.refresh()}><RefreshCw /></Button></div>{result.data?.error && <p className="mt-2 text-xs text-muted-foreground">{result.data.error}</p>}<p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0" /> 3% in-app fee · 50% Locket / 50% Holder Rewards</p><Button disabled className="cta-deploy mt-3 h-12 w-full">Wallet execution awaiting verified fee settlement</Button><p className="mt-2 text-xs text-muted-foreground">Quote only. No wallet funds move. Gas and slippage apply when execution is enabled.</p></section>;
}
