<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Preserve the imported file-based TanStack routes and game modules; retain this project’s managed integration files and framework versions because source project settings and credentials are project-scoped.
- War Vault signs claims with WAR_VAULT_SIGNER_KEY (falls back to CLAIM_SIGNER_PRIVATE_KEY); a partial unique index allows one open voucher per player per asset, because parallel requests must never lock the same balance twice.
- vite.config maps the exact specifier "buffer" to the npm "buffer/" package only in the client environment (clientBufferAlias plugin): a prefix match also catches "buffer/" and loops the dev bundler, and on the server the CommonJS package breaks SSR ("require is not defined").
- Pop-ups use `src/components/ui/TacticalModal.tsx` (portaled to body, sound + haptic on open) so every dialog shares one HUD style and sits above animated tab containers.
- Client reads of market data go through `src/lib/cache/metric-cache.ts` (`useCachedQuery`), because tabs remount on switch and must paint from cache instead of refetching.
- Apocalypse radiation, apex standings and bunker perks live in pure `src/lib/apocalypse/engine.ts`; perks may only restate rules the game already applies, so the UI never promises bonuses that don't exist.
- Quick swaps are quoted live from swap.coffee per venue (`src/lib/dex/routes.ts` + `routes.server.ts`; simulated `coffeeswap.ts` only as offline fallback), only through WHITELISTED/COMMUNITY jettons, and executed in-game: the server re-quotes and has swap.coffee build the tx, `checkSwapTxs` caps the GRAM sent at amount + gas, and the player signs via TonConnect — never by sending them to an outside app.
- Game screens build from shared HUD classes in `src/styles.css` (`holo-panel`, `hud-card`, `hud-title`, `hud-label`, `hud-chip`, `hud-input`, `hud-segment`, `cta-*`) and theme tokens only, never palette classes like zinc-/amber-, so the whole game restyles from one place.
- Public War Room data, the MCP tools and /api/public/agents all read from `src/lib/war-room/snapshot.server.ts`, so every public surface exposes the same aggregated, non-personal data.
- Wallet ownership is proven with ton_proof via `src/lib/onchain/ton-proof*.ts` (server-signed one-time payload + Ed25519 check); never trust a wallet address sent alone.
- Game SQL runs on Neon when NEON_API_KEY/DATABASE_URL is set, otherwise on Lovable Cloud through the service-role-only `public.game_exec_sql` (tables in schema `game`, values inlined by `src/lib/db/sql-literal.ts`), so the raw-SQL game layer needs no rewrite; applied DDL is remembered in `_ddl_applied` so cold workers skip the bootstrap.
- Bunker LP rules live in pure `src/lib/bunker/lp.ts`; Doomsday USD₮ projections and the seven-day lifecycle live in pure `src/lib/apocalypse/bunker-settlement.ts`. Deposits stay non-custodial, settlement snapshots expose no user/wallet identifiers, and estimates never execute swaps or redemptions.
- Home keeps the new coin-army Battlefield and real-wallet MemeWarBoard in separate permanently mounted modes, because free skirmishes must never execute wallet swaps.
- The classic merge board (merge/spawn/hybrid logic, its modals, war mode, unit images) is deleted; only its GameState fields remain, tagged `@legacy`, because old saves must still load and sync. Do not resurrect legacy actions; the new coin-army Battlefield uses an independent engine and session store.

- Coin logos fall back to `/api/public/jetton-logo/$master` (TonAPI, then STON.fi) via `CachedTokenImage`'s `master` prop, so any coin with a known address shows its real logo instead of initials.
- The War Command deck (`src/components/command/WarCommandDeck.tsx`) is shared by the Play tab and /war-command, so both views stay identical.
- Arena promotions are 50 USD₮ jetton transfers to the Claim Treasury with a per-intent `PROMO:` comment, granted only after `settledPromo` (src/lib/arena/promo.ts) matches the TonAPI event, because a slot must never be granted on a client claim.
- Whale Radar trades come from GeckoTerminal (src/lib/whale/radar.server.ts, 2-minute cache) and enter the public War Room snapshot without wallet addresses, so the free API limit holds and no personal data leaks.
- Citadel synergy (`src/lib/warmap/synergy.ts`) boosts Coin Board season points only from the LIVE map, applied server-side at battle settlement, because simulation tiles must never change real standings.
- Coin Board Top 100 ranks by 24h volume (liquidity tiebreak) in pure `src/lib/memewar/top100.ts` from cached STON.fi market data; tiers Apex #1–10 / Frontline / Death Row #96–100, because STON.fi has no free per-token tx counts.
- Nations are presented as Syndicates/Cabals (KOL/dev tiers Shill Recruit→Cabal Kingpin) via labels only; internal nation tables and code names stay, so saves and APIs keep working.
- `getMarketCoins` shares one in-flight STON.fi download across callers, because the asset/pool lists are tens of MB and parallel downloads stall the worker.
- tsconfig keeps the imported game's looser compiler flags; the migrated code relies on them.
- Market momentum rules live in pure `src/lib/market/momentum.ts`; per-token intel (24h move, volume surge, venues) comes from GeckoTerminal via `src/lib/market/token-intel.server.ts` (10-min cache) and multiplies season points server-side at battle settlement (unreadable feed → ×1), so the Token Detail badge always matches what settlement pays.
- Faction combat perks live in pure `src/lib/factions/combat-perks.ts` and are applied both in battle settlement and the battle preview, so the shown bonus always equals what is paid.
- War Map lore names come from `src/lib/warmap/lore.ts` as display-only labels; the A1-1 grid code stays the canonical sector id.
- Presentation adapters use existing claim and audit capabilities only; missing live evidence is unverified, missing reactor metrics are unavailable, and atomic sweeps remain disabled until an executable settlement path exists, because UI must never invent balances or financial guarantees.
- Active-call board badges and Command feeds share the metric cache and pure selection in `src/lib/calls/active.ts`, because remounts must not multiply calls and expired calls must stop appearing active.
- Burn-address validation uses SDK-free account/checksum parsing; token proof UI remains lazy so inspecting coins never requires a wallet or a Buffer global.
- Claim Center separates multi-asset vault rewards from legacy game rewards rather than merging ledgers, because their balances and settlement paths are distinct.
- Synthesized effects share one lazy audio context with master-gain muting and hidden-page suspension, because unsupported audio must never break game actions.
- The opening intro (`IntroSequence.tsx`) uses the Living Locket Reactor artwork asset, 3D orbiting Jetton badges, synced heartbeat audio/haptics, device-persisted completion, and reduced-motion safety, with a Replay Intro action in `CommanderDossier`, because onboarding must remain skippable without a wallet.
- The main route (`src/routes/index.tsx`) keeps the Coin Board permanently mounted above the 5-button `TacticalBottomDock` and opens secondary modules (War Map, Bunker, Armory, Season, Rewards, Profile) in `CommandModuleModal` (`TacticalModal`), so players never lose board scroll or selection state.
- Bunker yield comparison lives in pure `src/lib/bunker/yield-matrix.ts` + 5-minute cached `yield-matrix.server.ts`, comparing Tonstakers staking APY (live feed with reference fallback) against `$LOCKET` 3% GRAM reflections (`EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq`) and failing closed when live `$LOCKET` volume/market cap is unavailable.
- Faction dispatches use only the public snapshot's factual dispatch, shared metric caching and coalesced bounded AI calls; permanent gateway denials pause inference so browsing cannot repeatedly spend on failures.
- Commander Dossier uses the existing authenticated Telegram session and address-keyed public wallet reads; game credits, on-chain holdings and Telegram checkout remain separate because Mini App login does not expose personal Stars balances or private gifts.
- The Citadel contract remains an undeployed legacy draft; new source-specific policy helpers are not a financial executor, because allocation math must not imply audited or funded settlement.

- Citadel presentation accepts verified season/paid-receipt evidence only; Arena funds, Glory, daily streaks and sample opponents never supply season balances or win records, because unrelated ledgers and projections must not masquerade as earnings.

- Merge-war sessions use the existing verified Telegram session and service-only public tables through the SQL adapter; revision-checked state, events and Glory changes execute atomically, because replayed actions must not mint rewards twice.
- Generic coin trades are quotes only until verified fee execution is available; unit-pack counters never represent wallet tokens, because unfunded rewards must not appear delivered.
