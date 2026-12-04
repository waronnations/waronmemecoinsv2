import { createFileRoute, Link } from "@tanstack/react-router";
import { LOCKET_MASTER, TREASURY_WALLET, PARTNER_FEE_BPS } from "@/lib/reactor/locket";
import { SeasonWarSpoilsCard } from "@/components/citadel/SeasonWarSpoilsCard";
import { CITADEL_GOVERNANCE, GRAM_SPLIT } from "@/lib/citadel/war-spoils";

export const Route = createFileRoute("/reactor")({
  head: () => ({
    meta: [
      { title: "Locket Citadel · War On Memecoins" },
      { name: "description", content: "Unified Locket Citadel contract ($LOCKET, GRAM, USD₮), 50/50 GRAM split, and skill-first Season USD₮ War Spoils." },
      { property: "og:title", content: "Locket Citadel · War On Memecoins" },
      { property: "og:description", content: "50/50 GRAM split into $LOCKET buybacks and the recurring Season USD₮ War Spoils Vault." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reactor,
});

function Reactor() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl space-y-4 p-4">
      <Link to="/" className="hud-chip">← Back</Link>
      <section className="holo-panel space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="hud-title">Locket Citadel</h1>
          <span className="hud-chip text-[10px] text-neon-cyan">{CITADEL_GOVERNANCE.governanceModel} · {CITADEL_GOVERNANCE.timelockHours}h</span>
        </div>
        <p className="text-xs text-muted-foreground">
          One unified contract for $LOCKET, GRAM, and USD₮ (legacy WARDOG/WARCAT buy/burn retired).
        </p>
        <p className="hud-label">$LOCKET Contract</p>
        <a className="block break-all font-mono text-xs text-primary underline" href={`https://tonviewer.com/${LOCKET_MASTER}`} target="_blank" rel="noreferrer">{LOCKET_MASTER}</a>
        <div className="hud-card p-3 text-xs">GRAM rewards split: <b>{GRAM_SPLIT.locketBuyback * 100}%</b> $LOCKET buyback · <b>{GRAM_SPLIT.usdtSeasonVault * 100}%</b> USD₮ Season War Spoils Vault</div>
        <div className="hud-card p-3 text-xs">Swap fee: {PARTNER_FEE_BPS / 100}% · Slashed call bonds: 100% routed to Locket Citadel</div>
        <div className="hud-card p-3 text-xs">Recurring Season Apocalypse: splits ONLY the active season&apos;s USD₮ vault, then starts the next season</div>
        <div className="hud-card p-3 text-xs">{TREASURY_WALLET ? "On-chain fee routing live" : "On-chain routing opens once the Locket Citadel multisig address is deployed"}</div>
      </section>
      <SeasonWarSpoilsCard />
    </main>
  );
}
