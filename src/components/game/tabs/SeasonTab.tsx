import { TabHero } from "@/components/game/TabHero";
import { LeaderboardPanel } from "@/components/Panels";
import { SeasonWarSpoilsCard } from "@/components/citadel/SeasonWarSpoilsCard";
import type { GameState } from "@/lib/game-state";
import type { useLeaderboard } from "@/hooks/use-server-progress";

export function SeasonTab({ state, leaderboard, myUserId, authenticated }: {
  state: GameState;
  leaderboard: ReturnType<typeof useLeaderboard>["entries"];
  myUserId: number | null;
  authenticated: boolean;
}) {
  const completedMissions =
    (state.dailyQuests ?? []).filter((q: { claimed?: boolean }) => Boolean(q?.claimed)).length +
    (state.tasks ?? []).filter((t: { claimed?: boolean; completed?: boolean }) => Boolean(t?.claimed || t?.completed)).length;
  const battlesWon = Math.floor((state.glory ?? 0) / 100);
  const wardsDefended = state.dailyStreak ?? 0;
  const raids = state.totalNukesLaunched ?? 0;

  return (
    <div className="space-y-4">
      <TabHero tab="season" />
      <SeasonWarSpoilsCard
        battlesWon={battlesWon}
        wardsDefended={wardsDefended}
        raids={raids}
        missions={completedMissions}
      />
      <LeaderboardPanel state={state} serverEntries={leaderboard} myUserId={myUserId} authenticated={authenticated} />
    </div>
  );
}