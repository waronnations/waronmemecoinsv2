import { Copy, ExternalLink, Gift, Medal, Play, Share2, Star, UserRound, Wallet, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { GameState } from "@/lib/game-state";
import type { SessionState } from "@/hooks/use-telegram-session";
import { TacticalModal } from "@/components/ui/TacticalModal";
import { ActionButton } from "@/components/ActionButton";
import { usePayments } from "@/components/payments/PaymentProvider";
import { useCachedQuery } from "@/lib/cache/use-cached";
import { readWalletHoldings } from "@/lib/profile/wallet-holdings";
import { GIFT_BOXES, type GiftBoxId } from "@/lib/constants/gifts";
import { REFERRAL_BOT } from "@/lib/referrals.shared";
import { haptic, shareUrl } from "@/lib/telegram";
import { getLevel, getRank } from "@/lib/ranks";

export function CommanderDossier({ state, session, onClose, onArmory, onProfile, onReplayIntro }: {
  state: GameState; session: SessionState; onClose: () => void; onArmory: () => void; onProfile: () => void; onReplayIntro?: () => void;
}) {
  const { connected, address, connectWallet, disconnectWallet } = usePayments();
  const user = session.status === "authenticated" ? session.user : null;
  const { rank } = getRank(state.glory);
  const wallet = useCachedQuery(connected && address ? `profile:wallet:${address}` : null, 60000, () => readWalletHoldings(address));
  // The shared hook retains its previous result while keys change; never paint another wallet's balances.
  const currentWallet = wallet.data?.address === address ? wallet.data : undefined;
  const gifts = (Object.keys(GIFT_BOXES) as GiftBoxId[]).filter(id => (state.giftBoxes?.[id] ?? 0) > 0);
  const copy = async () => {
    try { await navigator.clipboard.writeText(address); haptic("light"); toast.success("Wallet address copied"); }
    catch { toast.error("Could not copy wallet address"); }
  };
  const cta = "flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-bold";
  return <TacticalModal open onClose={onClose} title="Commander Dossier" badge="Personnel file" badgeIcon={UserRound} subtitle={`${rank.name} · Level ${getLevel(state.glory)}`}>
    <div className="mt-4 flex items-center gap-3">
      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full border border-primary text-primary">
        {user?.photoUrl ? <img src={user.photoUrl} alt="Telegram profile" className="h-full w-full object-cover" onError={e => { e.currentTarget.hidden = true; }} /> : <UserRound className="h-7 w-7" />}
      </div>
      <div className="min-w-0"><h3 className="break-words text-base font-black">{user ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || "Commander" : "Guest Commander"}</h3>
        <p className="break-words text-xs text-muted-foreground">{user?.username ? `@${user.username}` : user ? "Telegram connected" : session.status === "authenticating" ? "Connecting Telegram…" : session.status === "error" ? "Telegram connection failed" : "Telegram not connected"}</p>
        {user && <p className="mt-1 font-mono text-[10px] text-muted-foreground">Telegram ID {user.telegramId}</p>}
      </div>
    </div>
    <div className="mt-4 border-y border-border py-3">
      <div className="hud-label">Game progress · not wallet holdings</div>
      <div className="mt-2 flex items-center gap-2 text-primary"><Medal className="h-4 w-4" /><span className="font-mono font-bold">{state.glory.toLocaleString()} Glory</span></div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{state.wardogTokens.toLocaleString()} WARDOG credits</span><span>{state.warcatTokens.toLocaleString()} WARCAT credits</span></div>
    </div>
    <section className="mt-4"><div className="flex items-center justify-between"><h3 className="hud-title"><Wallet className="h-4 w-4" /> Wallet holdings</h3>{connected && <ActionButton aria-label="Refresh wallet holdings" title="Refresh holdings" onClick={() => void wallet.refresh()} className="grid h-11 w-11 place-items-center text-primary"><RefreshCw className="h-4 w-4" /></ActionButton>}</div>
      {connected && address ? <>
        <p className="my-2 break-all font-mono text-[10px] text-muted-foreground">{address}</p>
        <div className="grid grid-cols-2 gap-2"><ActionButton onClick={() => void copy()} className={cta}><Copy className="h-4 w-4" /> Copy address</ActionButton><a href={`https://tonviewer.com/${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer" className={cta}><ExternalLink className="h-4 w-4" /> Tonviewer</a></div>
        {!currentWallet ? <p className="py-3 text-xs text-muted-foreground">{wallet.error || "Reading wallet holdings…"}</p> : <>
          {currentWallet.partial && <p className="mt-3 text-xs text-muted-foreground">Some wallet data is unavailable.</p>}
          <div className="mt-2 divide-y divide-border">{currentWallet.holdings.map(token => <div key={token.master} className="flex items-start justify-between gap-3 py-2"><div className="min-w-0"><div className="break-words text-xs font-bold">{token.symbol}</div><p className="break-words text-[10px] text-muted-foreground">{token.name}</p></div><span className="max-w-[60%] break-all text-right font-mono text-xs">{token.amount}</span></div>)}</div>
          <p className="mt-2 text-[10px] text-muted-foreground">Checked {new Date(currentWallet.checkedAt).toLocaleTimeString()}</p>
        </>}
        <ActionButton onClick={() => void disconnectWallet()} className={`${cta} mt-3 w-full`}>Disconnect wallet</ActionButton>
      </> : <ActionButton onClick={() => void connectWallet()} className={`${cta} mt-2 w-full`}><Wallet className="h-4 w-4" /> Connect TON wallet</ActionButton>}
    </section>
    <section className="mt-4 border-t border-border pt-3"><h3 className="hud-title"><Gift className="h-4 w-4" /> Game supply drops</h3>
      {gifts.length ? gifts.map(id => <div key={id} className="mt-2 flex items-center gap-3"><img src={GIFT_BOXES[id].closedImg} alt="" className="h-9 w-9 object-contain" /><span className="flex-1 text-xs">{GIFT_BOXES[id].name}</span><span className="font-mono text-sm">×{state.giftBoxes?.[id]}</span></div>) : <p className="mt-2 text-xs text-muted-foreground">No unopened game supply drops.</p>}
      <p className="mt-2 text-[10px] text-muted-foreground">Private Telegram gifts are not shared with this Mini App.</p>
    </section>
    <section className="mt-4 border-t border-border pt-3"><h3 className="hud-title"><Star className="h-4 w-4" /> Telegram Stars</h3><p className="mt-2 text-xs text-muted-foreground">Your personal Stars balance stays in Telegram. Purchases use Telegram checkout.</p><ActionButton onClick={onArmory} className={`${cta} mt-3 w-full`}><Star className="h-4 w-4" /> Open Armory · Stars & boosts</ActionButton></section>
    <div className="mt-4 grid grid-cols-2 gap-2"><ActionButton onClick={onProfile} className={cta}><UserRound className="h-4 w-4" /> Full profile</ActionButton><ActionButton disabled={!user} onClick={() => { if (user) shareUrl(`https://t.me/${REFERRAL_BOT}?start=${encodeURIComponent(user.referralCode)}`, "Join my squad in War On Memecoins"); }} className={cta}><Share2 className="h-4 w-4" /> Invite squad</ActionButton></div>
    {onReplayIntro && <ActionButton onClick={onReplayIntro} className={`${cta} mt-2 w-full text-neon-cyan`}><Play className="h-4 w-4" /> Replay Locket Intro</ActionButton>}
  </TacticalModal>;
}