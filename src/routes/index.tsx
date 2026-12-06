// src/routes/index.tsx
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef, useCallback } from "react";
import { Toaster, toast } from "sonner";

import { useGame } from "@/lib/game/use-game";
import { MAX_ENERGY } from "@/lib/constants";
import { RECOVER_ENERGY_TOKEN_COST } from "@/lib/constants";
import { initTelegram } from "@/lib/telegram";
import { useTelegramSession } from "@/hooks/use-telegram-session";
import { useLeaderboard, useServerProgress } from "@/hooks/use-server-progress";
import { useNotificationScheduler } from "@/hooks/use-notification-scheduler";
import { useGameHandlers } from "@/hooks/use-game-handlers";
import { TopBar } from "@/components/TopBar";
import { GameModals } from "@/components/game/GameModals";
import { IntroSequence } from "@/components/intro/IntroSequence";
import { Button } from "@/components/ui/button";
import { BattlefieldTab } from "@/components/battlefield/BattlefieldTab";
import { TradingDesk } from "@/components/merge-war/TradingDesk";
import { WarTreasuryPanel } from "@/components/merge-war/WarTreasuryPanel";
import { MemeWarBoard } from "@/components/memewar/MemeWarBoard";
import { WarCommandDeck, type DeckJump } from "@/components/command/WarCommandDeck";
import { TacticalBottomDock } from "@/components/nav/TacticalBottomDock";
import { CommandModuleModal, type CommandModalId } from "@/components/nav/CommandModuleModal";
import type { EarnSub } from "@/components/game/tabs/EarnTab";
import { PutyaCompanion } from "@/components/putya/PutyaCompanion";
import { CommandBriefing, briefingKey } from "@/components/briefing/CommandBriefing";
import { ApocalypseTicker } from "@/components/apocalypse/ApocalypseTicker";
import { useTelegramBackButton } from "@/hooks/use-telegram-ui";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "War On Memecoins — Free Battlefield & TON Coin Wars" },
      {
        name: "description",
        content:
          "Enlist in a coin army, merge free on a 10×10 Battlefield, follow live TON intel, and enter the separate real-wallet Coin War.",
      },
      {
        property: "og:title",
        content: "War On Memecoins — Free Battlefield & TON Coin Wars",
      },
      {
        property: "og:description",
        content:
          "Enlist in a coin army, merge free on a 10×10 Battlefield, follow live TON intel, and enter the separate real-wallet Coin War.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@waronnations" },
    ],
  }),
  component: WaronMergePage,
});

function WaronMergePage() {
  const game = useGame();
  const [mainMode, setMainMode] = useState<"battlefield" | "coinwar" | "desk" | "treasury">("battlefield");
  const [activeModal, setActiveModal] = useState<CommandModalId | null>(null);
  const [earnSub, setEarnSub] = useState<EarnSub>("vault");
  const [showDaily, setShowDaily] = useState(false);
  const [showBriefing, setShowBriefing] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);


  const session = useTelegramSession();
  const authenticated = session.status === "authenticated";

  const {
    forceSync,
    pullFromServer,
    lastError,
    status: syncStatus,
  } = useServerProgress({
    authenticated,
    localState: game.hydrated ? game.state : null,
    hydrate: game.hydrate,
    applyServerState: game.applyServerState,
    applyServerEconomy: game.applyServerEconomy,
  });

  const { entries: leaderboard, refresh: refreshLeaderboard } = useLeaderboard({
    authenticated,
    limit: 200,
  });

  useNotificationScheduler({
    authenticated,
    state: game.hydrated ? game.state : null,
  });

  const lastRateToastRef = useRef(0);

  const softRateLimitToast = useCallback(() => {
    const now = Date.now();
    if (now - lastRateToastRef.current < 4000) return;
    lastRateToastRef.current = now;
    toast.message("Slow down a bit", { duration: 1200 });
  }, []);

  useEffect(() => {
    initTelegram();
  }, []);

  const [showIntro, setShowIntro] = useState(false);
  useEffect(() => {
    try {
      if (window.localStorage.getItem("won:recruit-briefing") !== "1" && window.sessionStorage.getItem("intro-seen") !== "1") setShowIntro(true);
    } catch { /* storage blocked */ }
  }, []);
  const finishIntro = useCallback(() => {
    setShowIntro(false);
    try {
      window.sessionStorage.setItem("intro-seen", "1");
      window.localStorage.setItem("won:recruit-briefing", "1");
    } catch { /* storage blocked */ }
    setActiveModal(null);
    if (!game.state.hasSeenTutorial) {
      if (typeof game.grantStarterPack === "function") game.grantStarterPack();
      else game.dismissTutorial?.();
      void forceSync();
    }
  }, [game, forceSync]);

  useEffect(() => {
    if (!authenticated) return;
    const onVis = () => {
      if (document.visibilityState === "visible") {
        void forceSync();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [authenticated, forceSync]);

  // Telegram top-bar back button: close open command modal -> stay on War board.
  useTelegramBackButton(
    showBriefing
      ? null
      : activeModal !== null
        ? () => setActiveModal(null)
        : null,
  );

  const closeBriefing = useCallback(() => {
    setShowBriefing(false);
    try {
      window.localStorage.setItem(briefingKey(), "1");
    } catch {
      /* storage blocked */
    }
  }, []);

  const ranksSyncedRef = useRef(false);
  useEffect(() => {
    if (activeModal !== "apocalypse" || !authenticated) {
      ranksSyncedRef.current = false;
      return;
    }
    if (ranksSyncedRef.current) return;
    ranksSyncedRef.current = true;

    let cancelled = false;
    (async () => {
      await forceSync();
      if (!cancelled) await refreshLeaderboard();
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModal, authenticated]);

  useEffect(() => {
    if (!lastError) return;
    if (lastError === "rate_limited") softRateLimitToast();
  }, [lastError, softRateLimitToast]);

  const canRecoverWardog =
    game.state.energy < MAX_ENERGY &&
    game.state.wardogTokens >= RECOVER_ENERGY_TOKEN_COST;
  const canRecoverWarcat =
    game.state.energy < MAX_ENERGY &&
    game.state.warcatTokens >= RECOVER_ENERGY_TOKEN_COST;

  const missionsBadge =
    (game.state.dailyQuests?.filter((q) => q.progress >= q.target && !q.claimed)
      .length ?? 0) +
    (game.state.tasks?.filter((t) => t.done && !t.claimed).length ?? 0) +
    (game.canClaimDaily() ? 1 : 0);

  const handleDeckJump = useCallback((to: DeckJump) => {
    if (to === "swap") {
      setEarnSub("swap");
      setActiveModal("rewards");
    } else if (to === "bunker") {
      setActiveModal("bunker");
    }
  }, []);

  const serverReady = authenticated && syncStatus === "ready";

  const {
    claimDaily,
    handleRecoverEnergy,
    handleLaunchNuke,
    handleClaimTask,
    handleClaimDailyQuest,
  } = useGameHandlers({
    game,
    authenticated,
    serverReady,
    forceSync,
    pullFromServer,
    softRateLimitToast,
    setShowDaily,
  });

  void handleClaimTask;
  void handleClaimDailyQuest;

  if (!game.hydrated) {
    return (
      <div className="hud-shell tac-tone-cyan flex min-h-screen flex-col items-center justify-center gap-3">
        <span className="tac-badge"><span aria-hidden className="tac-blink" /> Establishing uplink</span>
        <span className="tac-text font-mono text-sm font-black uppercase">Loading…</span>
      </div>
    );
  }

  return (
    <div className="app-shell hud-shell mx-auto flex max-w-4xl flex-col text-foreground">
      <Toaster position="top-center" theme="dark" richColors />
      <TopBar
        state={game.state}
        session={session}
        onArmory={() => setActiveModal("armory")}
        onProfile={() => setActiveModal("profile")}
        onReplayIntro={() => setShowIntro(true)}
      />
      <div className="px-3 pt-2">
        <ApocalypseTicker />
      </div>

      {authenticated && syncStatus !== "ready" && (
        <div className="px-3 pt-1">
          <div className="hud-card px-2.5 py-1 text-center font-mono text-[10px] font-black uppercase tracking-wider text-neon-amber">
            {syncStatus === "hydrating" && "Syncing progress…"}
            {syncStatus === "unavailable" && "Offline mode — local only"}
            {syncStatus === "error" && "Sync issue — will retry"}
            {syncStatus === "idle" && "Connecting…"}
          </div>
        </div>
      )}

      {/* Always-Mounted Unified Single-Page Battlefield */}
      <main className="app-main flex-1 overflow-y-auto px-3 pt-2 pb-24">
        <div className="mx-auto w-full space-y-5">
          <div className="hud-segment grid grid-cols-4" role="tablist" aria-label="War modes">
            {([ ["battlefield", "Battlefield"], ["coinwar", "Coin War"], ["desk", "War Room"], ["treasury", "Treasury"] ] as const).map(([id,label]) => <Button key={id} role="tab" aria-selected={mainMode === id} variant="ghost" className={`h-12 min-w-0 whitespace-normal px-1 text-xs ${mainMode === id ? "hud-segment-active" : "text-muted-foreground"}`} onClick={() => setMainMode(id)}>{label}</Button>)}
          </div>
          <div hidden={mainMode !== "battlefield"}><BattlefieldTab authenticated={authenticated} onRewardClaimed={async () => { await pullFromServer(); }} onHighStakes={() => setMainMode("coinwar")} /></div>
          <div hidden={mainMode !== "coinwar"}><WarCommandDeck onJump={handleDeckJump} /><MemeWarBoard embedded /></div>
          {mainMode === "desk" && <TradingDesk onJump={handleDeckJump} />}
          {mainMode === "treasury" && <WarTreasuryPanel />}
        </div>
      </main>

      <TacticalBottomDock
        active={activeModal && activeModal !== "profile" ? activeModal : null}
        onOpen={(mod) => setActiveModal((cur) => (cur === mod ? null : mod))}
        rewardsBadge={missionsBadge}
        bunkerReady
      />

      <CommandModuleModal
        active={activeModal}
        onClose={() => setActiveModal(null)}
        onFight={() => { setActiveModal(null); setMainMode("battlefield"); }}
        game={game}
        session={session}
        authenticated={authenticated}
        leaderboard={leaderboard}
        earnSub={earnSub}
        setEarnSub={setEarnSub}
        onOpenDaily={() => setShowDaily(true)}
        forceSync={forceSync}
        pullFromServer={pullFromServer}
        refreshLeaderboard={refreshLeaderboard}
        onLaunchNuke={handleLaunchNuke}
      />

      <PutyaCompanion
        state={game.state}
        authenticated={authenticated}
        hidden={showIntro || showBriefing || activeModal !== null}
        onOpenBriefing={() => setShowBriefing(true)}
        onGoBattlefield={() => { setActiveModal(null); setMainMode("battlefield"); }}
        onRestCollect={game.applyRestReward}
      />

      <CommandBriefing
        open={showBriefing}
        canClaimDaily={game.canClaimDaily()}
        streak={game.state.dailyStreak}
        onClaimDaily={claimDaily}
        onDeploy={() => {
          closeBriefing();
          setActiveModal(null);
          setMainMode("battlefield");
        }}
        onClose={closeBriefing}
      />

      {showIntro && <IntroSequence onDone={finishIntro} />}

      <GameModals
        game={game}
        showDaily={showDaily}
        setShowDaily={setShowDaily}
        claimDaily={claimDaily}
        showTutorial={showTutorial}
        setShowTutorial={setShowTutorial}
        forceSync={forceSync}
      />
    </div>
  );
}
