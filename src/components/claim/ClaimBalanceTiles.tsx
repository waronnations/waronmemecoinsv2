// src/components/claim/ClaimBalanceTiles.tsx
import { TOKENS } from "@/lib/tokens";
import type { ReactNode } from "react";

export type ClaimAssetTile = {
  key: string;
  symbol: string;
  claimable: number;
  accrued: number;
  locked: number;
};

export function RewardTile({
  symbol,
  claimable,
  claimed,
  total,
}: {
  symbol: string;
  claimable: number;
  claimed: number;
  total: number;
}) {
  return (
    <div className="hud-card p-3">
      <div className="hud-label">
        {symbol}
      </div>
      <div className="mt-1 text-lg font-mono font-black text-neon-cyan">
        {claimable.toFixed(2)}
      </div>
      <div className="mt-1 space-y-0.5 text-[0.55rem] leading-tight text-muted-foreground">
        <div>
          Claimable · <span className="text-foreground">{claimable.toFixed(2)}</span>
        </div>
        <div>
          Claimed · <span className="text-muted-foreground">{claimed.toFixed(2)}</span>
        </div>
        <div>
          Total earned · <span className="text-muted-foreground">{total.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

type LegacyTiles = {
  balances: { wardog: number; warcat: number };
  claimed?: { wardog: number; warcat: number };
  total?: { wardog: number; warcat: number };
};

type AssetTiles = {
  assets: readonly ClaimAssetTile[];
  action?: (asset: ClaimAssetTile) => ReactNode;
};

export function ClaimBalanceTiles(props: LegacyTiles | AssetTiles) {
  if ("assets" in props) {
    const format = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 6 });
    return (
      <div className="grid grid-cols-2 gap-2">
        {props.assets.map((asset) => (
          <div key={asset.key} className="hud-card flex min-w-0 flex-col gap-2 p-3">
            <div className="hud-label truncate">${asset.symbol}</div>
            <div className="break-all font-mono text-lg font-black text-neon-cyan">{format(asset.claimable)}</div>
            <div className="flex-1 text-[10px] text-muted-foreground">
              Earned {format(asset.accrued)}
              {asset.locked > 0 && <div>In claim {format(asset.locked)}</div>}
            </div>
            {props.action?.(asset)}
          </div>
        ))}
      </div>
    );
  }
  const { balances, claimed, total } = props;
  const c = claimed ?? { wardog: 0, warcat: 0 };
  const t = total ?? {
    wardog: balances.wardog + c.wardog,
    warcat: balances.warcat + c.warcat,
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      <RewardTile
        symbol={TOKENS.wardog.symbol}
        claimable={balances.wardog}
        claimed={c.wardog}
        total={t.wardog}
      />
      <RewardTile
        symbol={TOKENS.warcat.symbol}
        claimable={balances.warcat}
        claimed={c.warcat}
        total={t.warcat}
      />
    </div>
  );
}
