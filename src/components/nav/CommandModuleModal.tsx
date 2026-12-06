// Modal host for the Unified Single-Page Command Center modules.
// Renders War Map, Bunker (+ Yield Matrix & Staking), Armory, Apocalypse, Rewards, or Full Profile inside TacticalModal.
import { useState, type ComponentProps } from "react";
import { Gift, Map as MapIcon, Shield, Swords, Trophy, User } from "lucide-react";
import { TacticalModal } from "@/components/ui/TacticalModal";
import { WorldTab, type WorldSub } from "@/components/game/tabs/WorldTab";
import { EarnTab, type EarnSub } from "@/components/game/tabs/EarnTab";
import { BaseTab, type BaseSub } from "@/components/game/tabs/BaseTab";
import { SeasonTab } from "@/components/game/tabs/SeasonTab";
import { OpsTab } from "@/components/game/tabs/OpsTab";
import { BattlefieldTab } from "@/components/battlefield/BattlefieldTab";
import { YieldIntelligenceMatrix } from "@/components/bunker/YieldIntelligenceMatrix";
import { StakingTab } from "@/components/bunker/StakingTab";
import { BunkerLpBoard } from "@/components/bunker/BunkerLpBoard";
import { ReactorCoreCard } from "@/components/reactor/ReactorCoreCard";
import { VaultSplitCard } from "@/components/arena/VaultSplitCard";
import { DeathClockBanner } from "@/components/arena/DeathClockBanner";
import { CullBoard } from "@/components/arena/CullBoard";
import { hapticSelect } from "@/lib/telegram";
import { cn } from "@/lib/utils";
import type { DockModule } from "./TacticalBottomDock";
import type { useGame } from "@/lib/game/use-game";
import type { SessionState } from "@/hooks/use-telegram-session";

export type CommandModalId = DockModule | "profile";

const META: Record<CommandModalId, { title: string; subtitle: string; icon: typeof Shield; tone: "cyan" | "amber" | "green" }> = {
  map: { title: "War Map & Syndicates", subtitle: "Sectors, Cabals, Pacts & Nukes", icon: MapIcon, tone: "green" },
  bunker: { title: "Bunker & Yield Matrix", subtitle: "Tonstakers, $LOCKET 3% Reflections & LP Shelter", icon: Shield, tone: "cyan" },
  armory: { title: "Armory & Operations", subtitle: "Drones, Boosts, Telegram Stars & Strikes", icon: Swords, tone: "cyan" },
  apocalypse: { title: "Apocalypse Season", subtitle: "Doomsday Countdown, Cull & Standings", icon: Trophy, tone: "cyan" },
  rewards: { title: "Vault, Swap & Rewards", subtitle: "Claims, Quick Swap, Missions & Daily", icon: Gift, tone: "amber" },
  profile: { title: "Commander Profile", subtitle: "Inventory, Forge & Settings", icon: User, tone: "cyan" },
};

export function CommandModuleModal({
  active,
  onClose,
  onFight,
  game,
  session,
  authenticated,
  leaderboard,
  earnSub,
  setEarnSub,
  onOpenDaily,
  forceSync,
  pullFromServer,
  refreshLeaderboard,
  onLaunchNuke,
}: {
  active: CommandModalId | null;
  onClose: () => void;
  onFight: () => void;
  game: ReturnType<typeof useGame>;
  session: SessionState;
  authenticated: boolean;
  leaderboard: ComponentProps<typeof SeasonTab>["leaderboard"];
  earnSub: EarnSub;
  setEarnSub: (s: EarnSub) => void;
  onOpenDaily: () => void;
  forceSync: () => Promise<unknown>;
  pullFromServer: () => Promise<unknown>;
  refreshLeaderboard: () => Promise<unknown>;
  onLaunchNuke: ComponentProps<typeof WorldTab>["onLaunchNuke"];
}) {
  const [worldSub, setWorldSub] = useState<WorldSub>("nations");
  const [baseSub, setBaseSub] = useState<BaseSub>("profile");
  const [bunkerSub, setBunkerSub] = useState<"yield" | "stake" | "lp">("yield");
  const [armorySub, setArmorySub] = useState<"ops" | "battlefield">("ops");

  if (!active) return null;
  const meta = META[active];
  const Icon = meta.icon;

  return (
    <TacticalModal
      open
      onClose={onClose}
      tone={meta.tone}
      title={meta.title}
      subtitle={meta.subtitle}
      icon={<Icon className="h-5 w-5" />}
    >
      {active === "map" && (
        <WorldTab
          worldSub={worldSub}
          setWorldSub={setWorldSub}
          state={game.state}
          referralCode={game.state.referralCode}
          onEconomyChange={async () => {
            await forceSync();
            await pullFromServer();
            await refreshLeaderboard();
          }}
          onLaunchNuke={onLaunchNuke}
        />
      )}

      {active === "bunker" && (
        <div className="space-y-3">
          <div className="hud-segment p-0.5">
            {(
              [
                ["yield", "Yield Matrix"],
                ["stake", "Tonstakers"],
                ["lp", "LP Shelter"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => { hapticSelect(); setBunkerSub(id); }}
                className={cn(
                  "min-h-10 flex-1 rounded-lg text-[10px] font-black uppercase",
                  bunkerSub === id ? "hud-segment-active" : "text-muted-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {bunkerSub === "yield" && (
            <>
              <YieldIntelligenceMatrix onSelectStake={() => setBunkerSub("stake")} />
              <ReactorCoreCard />
              <VaultSplitCard />
            </>
          )}
          {bunkerSub === "stake" && <StakingTab />}
          {bunkerSub === "lp" && <BunkerLpBoard />}
        </div>
      )}

      {active === "armory" && (
        <div className="space-y-3">
          <div className="hud-segment p-0.5">
            {(
              [
                ["ops", "Armory & Ops"],
                ["battlefield", "Battlefield"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => { hapticSelect(); setArmorySub(id); }}
                className={cn(
                  "min-h-10 flex-1 rounded-lg text-[10px] font-black uppercase",
                  armorySub === id ? "hud-segment-active" : "text-muted-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {armorySub === "ops" ? (
            <OpsTab state={game.state} />
          ) : (
            <BattlefieldTab
              state={game.state}
              authenticated={authenticated}
              onRewardClaimed={async () => {
                await forceSync();
                await pullFromServer();
              }}
            />
          )}
        </div>
      )}

      {active === "apocalypse" && (
        <div className="space-y-3">
          <DeathClockBanner />
          <CullBoard />
          <SeasonTab
            state={game.state}
            leaderboard={leaderboard}
            myUserId={session.user?.id ?? null}
            authenticated={authenticated}
            onFight={onFight}
          />
        </div>
      )}

      {active === "rewards" && (
        <div className="space-y-3">
          {game.canClaimDaily() && (
            <button
              type="button"
              onClick={() => { onClose(); onOpenDaily(); }}
              className="cta-gold flex min-h-11 w-full items-center justify-center gap-2 text-xs font-black uppercase"
            >
              <Gift className="h-4 w-4" /> Claim Daily Streak (Day {game.state.dailyStreak + 1})
            </button>
          )}
          <EarnTab
            earnSub={earnSub}
            setEarnSub={setEarnSub}
            game={game}
            authenticated={authenticated}
            forceSync={forceSync}
          />
        </div>
      )}

      {active === "profile" && (
        <BaseTab
          baseSub={baseSub}
          setBaseSub={setBaseSub}
          state={game.state}
          authenticated={authenticated}
          user={session.user}
        />
      )}
    </TacticalModal>
  );
}