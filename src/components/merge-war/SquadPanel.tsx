import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Send, Shield, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCachedQuery } from "@/lib/cache/use-cached";
import { getSquadMessagesFn, postSquadMessageFn, getMergeOverviewFn } from "@/lib/merge-war/battle.functions";
import { soldierRank } from "@/lib/merge-war/engine";

export function SquadPanel({ master, symbol, live, score }: { master: string; symbol: string; live: boolean; score: number }) {
  const get = useServerFn(getSquadMessagesFn), post = useServerFn(postSquadMessageFn), getOverview = useServerFn(getMergeOverviewFn);
  const messages = useCachedQuery(live ? `mergewar:chat:${master}` : null, 10_000, () => get({ data: { master } }), { refreshMs: 30_000 });
  const overview = useCachedQuery("mergewar:overview", 15_000, () => getOverview(), { refreshMs: 30_000 });
  const army = overview.data?.standings.find(s => s.master === master);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-3 border-b border-border pb-4"><div><p className="text-xs text-muted-foreground">Your rank</p><b className="text-lg text-neon-amber">{soldierRank(score)}</b></div><div><p className="text-xs text-muted-foreground">Active soldiers</p><b className="text-lg text-neon-cyan">{army?.soldiers ?? "—"}</b></div></div>
    <div className="flex items-center gap-2 text-sm"><Shield className="h-4 w-4 text-neon-cyan" /><span>${symbol} war chest</span><b className="ml-auto text-muted-foreground">Awaiting verified deposits</b></div>
    <div className="border-t border-border pt-4"><h3 className="hud-title text-sm">Squad mission</h3><p className="mt-2 text-sm">Merge 500 units in 1 hour.</p><p className="mt-1 text-xs text-muted-foreground">Raid scheduling and verified squad scoring pending. No mission bonus is credited yet.</p></div>
    <div className="border-t border-border pt-4"><h3 className="hud-title mb-3 flex items-center gap-2 text-sm"><Users className="h-4 w-4" /> Squad channel</h3>{!live ? <p className="text-sm text-muted-foreground">Enlist through your verified Telegram account to join the squad.</p> : <>
      <div className="max-h-64 space-y-3 overflow-y-auto">{messages.data?.length ? messages.data.map((m,i) => <div key={`${m.at}-${i}`} className="border-l-2 border-neon-cyan pl-3"><b className="text-xs text-neon-cyan">{m.mine ? "You" : m.name}</b><p className="break-words text-sm">{m.message}</p></div>) : <p className="text-sm text-muted-foreground">{messages.error ? "Squad uplink unavailable." : "Your squad's first message starts here."}</p>}</div>
      <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); if (!text.trim() || busy) return; setBusy(true); setError(null); post({ data: { master, message: text.trim() } }).then(() => { setText(""); void messages.refresh(); }).catch(() => setError("Message could not be sent.")).finally(() => setBusy(false)); }}><input aria-label="Squad message" maxLength={280} value={text} onChange={e => setText(e.target.value)} className="hud-input min-w-0 flex-1 px-3 py-2 text-sm" placeholder="Rally your squad…" /><Button aria-label="Send squad message" title="Send squad message" type="submit" size="icon" disabled={busy || !text.trim()}><Send /></Button></form>{error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </>}</div>
  </div>;
}
