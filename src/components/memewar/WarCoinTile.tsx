// src/components/memewar/WarCoinTile.tsx
import { motion } from "framer-motion";
import type { WarHolding } from "@/lib/memewar/types";
import { CoinLogo, fmtAmount, fmtUsd } from "./CoinLogo";
import { cn } from "@/lib/utils";
import { Crown, Flame, TrendingDown } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { CallChip } from "@/components/calls/CallChip";
import type { ActiveCall } from "@/hooks/use-active-calls";
const MotionButton = motion.create(ActionButton);

export function WarCoinTile({
  holding,
  index,
  power,
  selected,
  dropTarget,
  onTap,
  onDropOn,
  champion = false,
  call,
}: {
  call?: ActiveCall | undefined;
  champion?: boolean;
  holding: WarHolding;
  index: number;
  /** 0..1 share of board value → glow strength. */
  power: number;
  selected: boolean;
  dropTarget: boolean;
  onTap: () => void;
  onDropOn: (targetIndex: number) => void;
}) {
  const { coin } = holding;
  const glow = Math.round(6 + power * 26);
  return (
    <MotionButton
      type="button"
      layout
      data-war-slot={index}
      drag
      dragSnapToOrigin
      dragElastic={0.6}
      whileDrag={{ scale: 1.12, zIndex: 50, rotate: -3 }}
      whileTap={{ scale: 0.95 }}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: selected ? 1.06 : 1 }}
      exit={{ opacity: 0, scale: 0.2, rotate: 25 }}
      onTap={onTap}
      onDragEnd={(_, info) => {
        const els = document.elementsFromPoint(info.point.x - window.scrollX, info.point.y - window.scrollY);
        const slot = els.map((e) => (e as HTMLElement).dataset?.warSlot).find((v) => v !== undefined && Number(v) !== index);
        if (slot !== undefined) onDropOn(Number(slot));
      }}
      className={cn(
        "war-tile relative flex aspect-[3/4] touch-none select-none flex-col items-center justify-center gap-1 rounded-lg border p-1.5 text-center",
        selected ? "border-neon-cyan" : dropTarget ? "border-neon-amber/70" : "border-neon-cyan/15",
      )}
      style={{ boxShadow: `0 0 ${glow}px color-mix(in srgb, var(${selected ? "--neon-cyan" : "--destructive"}) ${Math.round(25 + power * 60)}%, transparent)` }}
      aria-label={`${coin.symbol}: ${fmtAmount(holding.amount)} (${fmtUsd(holding.usd)})`}
    >
      {champion && (
        <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-full border border-neon-amber/70 bg-background/80 px-1 text-[8px] font-black uppercase text-neon-amber" aria-label="Champion coin">
          <Crown className="h-2.5 w-2.5" /> Champ
        </span>
      )}
      {!champion && coin.change24h != null && coin.change24h >= 20 && (
        <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-full border border-success/60 bg-background/80 px-1 text-[8px] font-black uppercase text-success" aria-label="Surging">
          <Flame className="h-2.5 w-2.5" /> Surge
        </span>
      )}
      {!champion && coin.change24h != null && coin.change24h <= -20 && (
        <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-full border border-destructive/60 bg-background/80 px-1 text-[8px] font-black uppercase text-destructive" aria-label="Bleeding">
          <TrendingDown className="h-2.5 w-2.5" /> Bleed
        </span>
      )}
      {coin.verified && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-success" aria-hidden />}
      <CoinLogo image={coin.image} imageRaw={coin.imageRaw} master={coin.master} symbol={coin.symbol} className="h-9 w-9 sm:h-11 sm:w-11" />
      <div className="w-full truncate text-[11px] font-black uppercase leading-none text-foreground">{coin.symbol}</div>
      <div className="flex h-5 w-full items-center justify-center">{call && <CallChip call={call} compact />}</div>
      <div className="w-full truncate text-[10px] font-bold leading-none text-muted-foreground">{fmtAmount(holding.amount)}</div>
      <div className="w-full truncate font-mono text-[10px] font-black leading-none text-neon-green">{fmtUsd(holding.usd)}</div>
      {coin.change24h != null && <div className={cn("text-[9px] tabular-nums", coin.change24h >= 0 ? "text-success" : "text-destructive")}>{coin.change24h >= 0 ? "+" : ""}{coin.change24h.toFixed(1)}%</div>}
      <div className="absolute inset-x-2 bottom-1 h-0.5 overflow-hidden rounded bg-muted">
        <div className="h-full bg-gradient-to-r from-destructive to-neon-amber" style={{ width: `${Math.max(4, power * 100)}%` }} />
      </div>
    </MotionButton>
  );
}
