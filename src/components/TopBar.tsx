// src/components/TopBar.tsx
import { motion } from "framer-motion";
import { Medal, Wallet, Swords, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { isMuted, onMuteChange, setMuted } from "@/lib/audio/mute";
import { type GameState } from "@/lib/game-state";
import { getRank, getLevel } from "@/lib/ranks";
import { cn } from "@/lib/utils";
import { usePayments } from "@/components/payments/PaymentProvider";
import { BunkerButton } from "@/components/bunker/BunkerButton";
import { ActionButton } from "@/components/ActionButton";
import { WardogTierBadge } from "@/components/money/WardogTierBadge";
import { useWardogTier } from "@/lib/money/use-wardog-tier";
import type { SessionState } from "@/hooks/use-telegram-session";
import { CommanderDossier } from "@/components/profile/CommanderDossier";

export function TopBar({ state, session, onArmory, onProfile, onReplayIntro }: { state: GameState; session: SessionState; onArmory: () => void; onProfile: () => void; onReplayIntro?: () => void }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const user = session.status === "authenticated" ? session.user : null;
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const { rank, next, progress } = getRank(state.glory);
  const level = getLevel(state.glory);
  const { connected, address, connectWallet, disconnectWallet } = usePayments();
  const tier = useWardogTier(connected ? address : null);

  return (
    <><div className="hud-bar sticky top-0 z-30 border-b px-3 py-3 backdrop-blur-xl">
      <div className="mx-auto max-w-md">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <ActionButton aria-label="Open Commander Dossier" title={user?.username ? `@${user.username} · Commander Dossier` : "Commander Dossier"} onClick={() => setProfileOpen(true)} className="grid h-11 w-11 place-items-center overflow-hidden rounded-lg border border-neon-cyan/60 bg-background/80 text-neon-cyan shadow-[0_0_16px_-6px_var(--neon-cyan)]">
              {user?.photoUrl && failedPhoto !== user.photoUrl ? <img src={user.photoUrl} alt="" className="h-full w-full object-cover" onError={() => setFailedPhoto(user.photoUrl)} /> : <Swords className="h-6 w-6" />}
            </ActionButton>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="neon-text-cyan text-[0.7rem] font-black uppercase leading-tight tracking-wide min-[400px]:text-sm min-[400px]:tracking-widest">
                  WAR ON MEMECOINS
                </div>
                <div className="text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground">
                  {rank.name} · Level {level}
                </div>
                {user && <div className="max-w-32 truncate text-[10px] text-primary">{user.username ? `@${user.username}` : user.firstName || "Commander"}</div>}
                <WardogTierBadge view={tier} className="mt-1" />
              </div>

              {next && (
                <div className="hidden shrink-0 text-right min-[400px]:block">
                  <div className="hud-label">
                    Next
                  </div>
                  <div className="text-xs font-black uppercase text-foreground">
                    {next.name}
                  </div>
                </div>
              )}
            </div>

            <div className="relative mt-2">
              <div className="progress-track w-full">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-neon-cyan to-neon-green"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(3, progress * 100)}%` }}
                  transition={{ duration: 0.55, ease: "easeOut" }}
                />
              </div>
              <div className="absolute -top-3.5 right-0 font-mono text-[10px] text-muted-foreground">
                {Math.floor(progress * 100)}%
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <div className="glory-pill flex items-center gap-1.5 rounded-xl px-2.5 py-1.5">
              <Medal className="h-3.5 w-3.5 text-gold" />
              <span className="text-[8px] font-black uppercase tracking-wider text-gold">Glory</span>
              <motion.span
                key={state.glory}
                initial={{ opacity: 0.5, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                className="neon-text-gold font-mono text-sm font-black tabular-nums"
              >
                {formatNum(state.glory)}
              </motion.span>
            </div>

            <div className="flex items-center gap-1">
              <MuteButton />
              <BunkerButton />
              <ActionButton
                type="button"
                title={
                  connected && address
                    ? `Connected ${address.slice(0, 6)}…${address.slice(-4)} · tap to disconnect`
                    : "Connect wallet (required for shop & paid actions)"
                }
                onClick={() => {
                  if (connected) void disconnectWallet();
                  else void connectWallet();
                }}
                className={cn(
                  "flex min-h-9 items-center gap-1 rounded-xl border px-2 py-1 text-[0.55rem] font-black uppercase tracking-wider transition",
                  connected
                    ? "border-neon-green/60 bg-neon-green/10 text-neon-green"
                    : "border-border bg-secondary text-muted-foreground",
                )}
              >
                <Wallet className="h-3 w-3" />
                {connected ? "On" : "Off"}
              </ActionButton>
            </div>
          </div>
        </div>
      </div>
    </div>
    {profileOpen && <CommanderDossier state={state} session={session} onClose={() => setProfileOpen(false)} onArmory={() => { setProfileOpen(false); onArmory(); }} onProfile={() => { setProfileOpen(false); onProfile(); }} onReplayIntro={onReplayIntro ? () => { setProfileOpen(false); onReplayIntro(); } : undefined} />}</>
  );
}

function MuteButton() {
  const [muted, setM] = useState(false);
  useEffect(() => { setM(isMuted()); return onMuteChange(setM); }, []);
  return (
    <ActionButton
      type="button"
      aria-label={muted ? "Turn sound on" : "Mute sound"}
      title={muted ? "Sound off · tap to turn on" : "Sound on · tap to mute"}
      onClick={() => setMuted(!muted)}
      className="flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-border bg-secondary px-2 py-1 text-muted-foreground"
    >
      {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-neon-cyan" />}
    </ActionButton>
  );
}

function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 10_000) return Math.floor(n / 1_000) + "k";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "k";
  return Math.floor(n).toString();
}
