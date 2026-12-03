// Sticky Bottom Tactical Dock: 5 one-thumb module launchers anchored above the bottom safe area.
// Keeps the Coin Board mounted underneath while opening each module in a TacticalModal.
import { Gift, Map as MapIcon, Shield, Swords, Trophy } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { haptic } from "@/lib/telegram";
import { cn } from "@/lib/utils";

export type DockModule = "map" | "bunker" | "armory" | "apocalypse" | "rewards";

const DOCK_ITEMS: {
  id: DockModule;
  label: string;
  icon: typeof Shield;
  tone: string;
}[] = [
  { id: "map", label: "War Map", icon: MapIcon, tone: "text-neon-green" },
  { id: "bunker", label: "Bunker", icon: Shield, tone: "text-neon-cyan" },
  { id: "armory", label: "Armory", icon: Swords, tone: "text-neon-cyan" },
  { id: "apocalypse", label: "Season", icon: Trophy, tone: "text-neon-cyan" },
  { id: "rewards", label: "Rewards", icon: Gift, tone: "text-gold" },
];

export function TacticalBottomDock({
  active,
  onOpen,
  rewardsBadge = 0,
  bunkerReady = false,
}: {
  active: DockModule | null;
  onOpen: (module: DockModule) => void;
  rewardsBadge?: number;
  bunkerReady?: boolean;
}) {
  return (
    <nav
      aria-label="Command dock"
      className="bottom-nav hud-bar fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around gap-1 px-1.5 py-1.5">
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isOpen = active === item.id;
          return (
            <ActionButton
              key={item.id}
              type="button"
              aria-pressed={isOpen}
              onClick={() => {
                haptic("light");
                onOpen(item.id);
              }}
              className={cn(
                "nav-item relative flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg border-0 bg-transparent px-1 py-1 text-[9px] font-black uppercase tracking-wider transition hover:bg-transparent hover:text-foreground",
                isOpen ? "hud-nav-active" : "text-muted-foreground",
              )}
            >
              <span className="nav-icon-wrap relative">
                <Icon className={cn("h-5 w-5 shrink-0", isOpen && item.tone)} />
                {item.id === "bunker" && bunkerReady && (
                  <span
                    aria-label="Bunker active"
                    className="wc-pulse absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-neon-cyan"
                  />
                )}
              </span>
              <span className="truncate">{item.label}</span>
              {isOpen && <span aria-hidden className="absolute bottom-0.5 h-0.5 w-6 rounded-full bg-neon-cyan shadow-[0_0_8px_var(--neon-cyan)]" />}
              {item.id === "rewards" && rewardsBadge > 0 && (
                <span className="absolute right-1 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-black text-destructive-foreground">
                  {rewardsBadge}
                </span>
              )}
            </ActionButton>
          );
        })}
      </div>
    </nav>
  );
}