## Revenue-funded memecoin war expansion (latest brief)
- [x] Shooter removed; free 10×10 coin-army skirmish Battlefield, same-tier merges, neighbor absorption, three-merge artillery, cached live market states, weekly radiation, intel-to-quote. Generic wallet execution stays locked.
- [x] Real-swap Coin Board preserved and permanently mounted as linked Coin War mode.
- [x] Telegram-authenticated server-checked skirmish saves, atomic revision/Glory settlement, shared aggregate feed, +35 Glory and unit-pack counters (8 rewarded skirmishes/week).
- [ ] Free real-token packs and unit-pack redemption: funded token inventory and delivery settlement are missing; unit-pack counters are not wallet tokens.
- [x] Weekly army enlistment, mid-week Deserter wipe/forfeiture, authenticated squad chat, rank ladder, capped 2,000-point skirmish contribution and aggregate army standings.
- [ ] Individual roster, real-swap/call scoring, raids and War Map army territories; pure scoring/raid helpers added but not connected.
- [x] New Battlefield uses Monday 00:00 UTC weekly sessions and 5-ring radiation.
- [ ] Cross-mode schedule alignment, recurring final-war Apocalypse and treasury rollover: season duration and settlement remain undecided.
- [ ] Verified Victory buyback executor, winning-coin airdrops, eligibility/wallet caps and share cards. Blocker: funded audited contract, verified wallets and production settlement.
- [ ] Vetted sponsorship deposits, army chest rollover and sponsor dashboard. Blocker: settlement contract and admission thresholds.
- [x] Tracked-army Overheated/Wounded radar, wallet holdings with matched-price values, factual Putya desk briefing and evidence-only Treasury presentation.
- [ ] All-market launch/price alerts and real-token guaranteed-delivery packs; free win packs, WARDOG boosts/Stars. Paid token delivery blocked until funded inventory and verified execution exist.
- [ ] Deploy live revenue accounting; pure integer policies added for: swaps 3% → 50/50; game margin 40/20/25/15; sponsorships 15/85. Financial executor blocked until audited deployment.
- [ ] $1 minimum wallet claim (confirmed), any-vetted-jetton fees, GRAM/USD₮ conversions, epoch Holder Rewards, coin-picker claims and funded LOCKET +10%. Blockers: admission thresholds, snapshots, funded bonus and settlement.
- [ ] Evidence-only public War Treasury/Reactor counters and transaction receipts.
- [ ] Unified trading desk, alerts, launch/whale radar and factual Putya army briefings ending “Not financial advice”.
- [x] Targeted new gameplay/revenue policy tests passed; mobile practice merge checked and preview compiled cleanly.
- [ ] Verified Telegram-session E2E, wallet settlement E2E and final desktop visual check remain unverified; credits ran out.

# Roadmap — WAR ON MEMECOINS production build

## Reactor intro & season reward presentation
- [x] Enlarge uncropped reactor artwork, exterior $LOCKET/GRAM/USD₮ orbit with dim rival targets, responsive radar backdrop, and first-screen prize/countdown hook; show pending season balance and distinguish the existing campaign clock until Citadel telemetry exists.
- [x] Make season spoils the hero, increase label readability, and route recruits directly to the Battlefield.
- [x] Remove Arena-pot-as-season-vault, invented 20-player field, and Glory/streak-as-battle-record assumptions; no sample field is used for earnings.
- [x] Add evidence-gated share-increase bursts and full-screen confirmed Apocalypse payout reveal; triggers are unit-tested, but real win/payout checks require the missing verified feed below.
- [x] Verification: 90 test files / 486 tests passed; final reward timing checks passed, clean preview build, and intro → Season → Battlefield checked on mobile/desktop without runtime errors or horizontal overflow; short-phone and wide-desktop reduced-motion layouts checked.
- [ ] Connect verified Citadel season balances, full player weights, battle records, configured season deadline and paid settlement receipts — blocked by absent deployed Citadel telemetry/settlement feed; Arena pools and legacy claims must not substitute.

## Unified Locket Citadel & Recurring Season War Spoils
- [x] Evolved WarVault into single `contracts/LocketCitadel.tact` handling only `$LOCKET`, `GRAM`, and `USD₮` with 50/50 GRAM split accounting, recurring Season `USD₮` Vault closure (`CloseSeason`), and 48h timelocked multisig governance; retired WARDOG/WARCAT ClaimTreasury buy/burn approach.
- [x] Pure skill-first War Spoils engine (`src/lib/citadel/war-spoils.ts`) + unit tests: 50/50 GRAM split, battle-action scoring (wins, wards defended, raids, missions), capped `$LOCKET` power multiplier (0 battle actions = 0 `USD₮`), and recurring Season Apocalypse lifecycle.
- [x] `SeasonWarSpoilsCard` wired into Season, Locket Citadel Vault, and `/reactor`; unverified balances/records now show pending rather than reusing Arena funds or inferred game activity. Updated `ReactorCoreCard`, `ApocalypseTicker`, and `VaultSplitCard`; scrubbed banned financial wording from UI components and routes with a regression test.
- [ ] Deploy `contracts/LocketCitadel.tact` to TON mainnet under a multisig owner, set `LOCKET_CITADEL_ADDRESS` + `WAR_VAULT_SIGNER_KEY`, and register the `$LOCKET` and `USD₮` jetton wallets.
- [ ] Finalize season length (weeks per season) once campaign cadence is decided.

## Commander profile follow-up
- [ ] Separate Glory from Telegram Stars; connect the header to the authenticated Telegram profile and a Commander Dossier.
- [ ] Display live connected-wallet holdings separately from game balances; expose supply inventory and Armory shortcuts without inventing personal Stars or Telegram gifts.
- [ ] Live Telegram/connected-wallet profile checks — requires an authorized Telegram session and wallet; personal Stars balances and private Telegram gifts are not available through Mini App login.

## Approved completion pass
- [x] SDK-free burn-address validation; live coin ranks 1/3/96/100 and two-coin battle dialogs checked at 360×599 and 1280×1800 without a wallet.
- [x] Shared lazy effects/soundscape context, immediate master mute, hidden-page suspension, keyboard/pointer feedback, persistent three-scene briefing, and critical-radiation last-stand presentation.
- [x] Citadel/recon audit: fortification already debits the vault atomically; Recon Drone already increases OPS hit chance. Added fortification success/error feedback without inventing speed/defense mechanics.
- [x] Full suite: 83 files / 462 tests passed; live faction dispatch, audio toggle, coin detail, battle dialog and guest briefing checked with no runtime errors or horizontal overflow.
- [ ] Signed-wallet and Telegram payout/fortification checks — blocked by a real authorized Telegram-linked wallet session and funded asset configuration.
- [ ] Remaining on-chain deployment/feed integrations below stay disabled until their named external requirements exist; no synthetic settlement or balances.

## Continuation UI integrations
- [x] Token Detail unknown-proof chips and evidence-safe admission adapter, checked on mobile/desktop.
- [x] Bunker Reactor metric layout and working /reactor shortcut; unavailable values remain dashes.
- [x] Dynamic enabled-asset basket in Vault and Claim Center, separate game reward ledger, tactile 25/50/75/Max selection.
- [x] Cached active-call chips on Coin Board/Top 100 and high-stakes War Command ticker; empty live feed checked, populated selection unit-tested.
- [x] Focused regression tests: 31 passing; mobile/desktop guest flows checked, no overflow or console errors; preview build OK.
- [ ] Live anti-rug verification — blocked by missing launchpad/LP audit feed; no verified badges fabricated.
- [ ] Live reactor totals/APY and deposit action — blocked by absent revenue/reserve/deposit service.
- [ ] Atomic Sweep All to GRAM — blocked by absent claim-to-swap settlement support; displayed disabled.
- [ ] Full requested asset roster and signed-wallet payout check — requires enabled vault asset configuration and a real Telegram-linked wallet session; current live assets only, no invented balances.

Phases land in order; each must be green (all tests pass, clean build, no dead references) before the next.
Every feature: implemented, unit-tested, fails gracefully when chain/Telegram/APIs are down, styled only with
HUD classes + theme tokens, and adds no client-side secrets.

## Phase 0 — Foundation & going public
- [x] Rename package to `war-on-nations`; remove template leftovers (README, top bar title)
- [x] Real README (vision, features, stack, local setup)
- [x] README live link (Telegram bot)
- [x] Public by default: no beta/invite gates; guests browse Coin Board, Top 100, Whale Radar, War Map; wallet only for balance actions; server rate limits kept
- [x] Burn address verified against the canonical TON blackhole (`0:000…0`, `src/lib/onchain/burn-address.ts`, tested)

## Phase 1 — $WARDOG economic engine
- [x] Pure pricing module `src/lib/money/wardog-pricing.ts`: 20% off when paying with WARDOG
- [x] Armory charges the discounted WARDOG price (server-side) and shows it
- [ ] War Map sector claims payable in WARDOG — needs jetton-payment settlement (money paths are off)
- [x] Citadel fortifications payable from the existing WARDOG syndicate vault — atomic level/balance update exists, pure pricing/role tests pass; live funded-session check remains pending.
- [x] "Get $WARDOG (20% OFF)" shortcut opens Quick Swap with WARDOG pre-selected when a WARDOG purchase is short
- [x] 50% burn / 50% War Vault split on every in-game WARDOG spend (Armory, syndicate buffs/shields, AI art) with a `wardog_burns` audit row per spend
- [ ] Execute queued burns on-chain from the Claim Treasury to the burn address — needs treasury signing set up (money paths)
- [x] Holder tiers 1k / 10k / 50k (pure, tested at 999/1000, 9999/10000, 49999/50000); tier badge in HUD and battle preview with "checking…" state
- [x] Battle Glory (+10/20/30%) and Apex Citadel Dominance (+10%) applied at Coin Board battle settlement
- [ ] Recon speed (+10%) and War Map defense (+5%) perks — hidden until recon missions and map defense exist

## Phase 1.5 — Master flag & Putya companion (live, `PUTYA_ENABLED = true`)
- [x] `src/lib/config/features.ts` with `PUTYA_ENABLED` master flag (now on)
- [x] Putya voice engine `src/lib/putya/voice.ts`: event-based lines, "Putya Mode" intensity, returns nothing while the flag is off (tested)
- [x] Putya HUD companion docked on the main game screen; speaks for daily claims, energy full, strikes, terrorist status and coin battles
- [x] Command Briefing delivered by Putya
- [x] Putya reacts to War Map sector captures and failed claims
- [x] Greetings on return and escalating Apocalypse presence (Putya calls out radiation at 50/75/90%)
- [x] Putya voices the live kill-feed toasts and the Telegram energy/daily reminders
- [x] Destress Tent (Putya dock + Base tab): rest = +1 energy & +2 Glory/min up to 1 h, 3 favor talks/day (+3 each) — pure `src/lib/putya/tent.ts`, tested
- [x] Favor ranks Recruit <60 / Confidante 60 / Empress 85 → HUD avatar frames, title badges, brag-card title, victory stickers
- [x] Combat audio & haptics: nuke detonation, sector capture, victory fanfare, alarms; Telegram haptics on strikes/alerts/wins (`src/lib/audio/combat-feedback.ts`, tested)
- [ ] $PUTYA economy hooks: holder perks, spend sinks with 50% burn / 50% War Vault, $PUTYA/$WARDOG pair

## Phase 2 — Citadel UI & on-chain money rails
- [x] CitadelCard: L0–L5, season boost, WARDOG cost with 20% badge + strikethrough, progress bar
- [x] Fortify gated to Leader/Officer + enough vault WARDOG; clear top-up / role messages
- [x] On-chain burn job for `wardog_burns` (fail-closed), scheduled every 15 min
- [ ] Burns actually sending — needs BURN_WALLET_MNEMONIC + money paths on (owner)
- [x] War Vault WARDOG vouchers next to USD₮/TON (one open voucher per player per asset)
- [ ] Holder perks: +10% recon speed (1k+), +5% sector defense (10k+) — switch on once Recon Drone / sector shields are live

## Phase 3 — Syndicate Armory & dual payments
- [x] Remove merge-era ShopPanel and dead references (keep legacy save fields; old Shop links open Packs)
- [x] Utility rules (pure, tested): Recon Drone 60 min, EMP Jammer 2 h, Bunker Overdrive +25%, crates 1/3/5 rolls — `src/lib/armory/utilities.ts`
- [x] Utility purchase + effects on server, Armory cards, crate opening animation in TacticalModal
- [x] Pay with WARDOG (20% off) or Telegram Stars; credit only after server-verified settlement (Stars webhook registers on the published https site)

## Phase 4 — Token intelligence
- [x] Venue badges (live liquidity venues from GeckoTerminal) in Token Detail
- [x] Universal Token Detail modal (Top 100): price, 24h move, volume, liquidity, momentum, chart link, in-game Trade for Quick Swap coins
- [x] Rally share to Telegram with momentum flavor text

## Phase 5 — Market-driven warfare & cabals
- [x] Market momentum engine (`src/lib/market/momentum.ts`, tested): +5% Surge ×1.10, +20% Overcharge ×1.25, −5% Radiation ×0.90, 2× volume Frenzy +0.15; applied at battle settlement
- [x] War Map market heat strip (faction 24h moves + momentum)
- [x] Dev Emblem, social links and War Chest top-donor leaderboard on the Syndicate page; donation log labels
- [x] Treaty rules (pure, tested): 24h–7d pacts, breach detection, Oathbreaker ×0.75 glory for 24h — `src/lib/syndicate/treaty.ts`
- [x] Treaty signing UI + storage, and applying the Oathbreaker penalty at settlement (nukes, battlefield strikes, weekly Glory)

## Phase 6 — Persistence & storytelling
- [ ] On-chain Season Artifacts at the end of each Apocalypse — requires a deployed collection/mint authority and an executable end-of-season mint path.
- [x] War Correspondent dispatch on the War Room from live public data (`src/lib/war-room/dispatch.ts`, tested)
- [x] AI-written faction-voice dispatches for all 12 factions; live CATS wire verified, shared 10-minute cache/coalescing, bounded requests and factual fallback on unavailable feeds/denials.

## Phase 7 — Audio & feel
- [x] Full synthesized Web Audio effects and opt-in radar/Geiger ambience with one lazy context, immediate master muting and unsupported-audio fallback.
- [x] Master mute in TopBar (saved, `src/lib/audio/mute.ts`)
- [x] Global pointer/keyboard action haptics plus semantic combat, claim, modal and fortification feedback; physical Telegram-device feel remains part of the live Mini App check.

## Phase 8 — Memorability pass
- [x] Three-scene Putya recruit briefing, skippable and device-persisted; mobile/desktop completion and revisit checked with reduced motion.
- [x] Kill Feed / War Feed with personality (+ Putya lines when enabled)
- [x] Critical-radiation Last Stand title, danger frame and animated skull using existing radiation rules; no new economic bonuses.
- [x] Big-win/big-loss synthesized stingers and semantic haptics on battle send/error, plus fortification feedback; real wallet settlement verification remains pending.

## Phase 9 — Final hardening
- [x] Full existing suite green (462 tests), content-route metadata audited, coin SDK dependency removed and roadmap reconciled.
- [x] E2E guest smoke: phone/desktop coins, battle preview, briefing, faction dispatch, mute and overflow checks.
- [ ] E2E wallet-connected and Telegram Mini App — requires a real authorized wallet/Telegram session; no financial execution claimed from guest tests.

---

## Earlier work (Meme Mayhem unified spec)
- [x] Collapsible command deck on home + Raid Squad share
- [x] 4-source coin logo lookup (TonAPI, STON.fi, DeDust, swap.coffee)
- [x] Top-100 / 50 USD₮ promo / 6h Death Clock rules (tested)
- [x] 60/25/15 vault split rules (tested)
- [x] Whale filter rules (tested)
- [x] Death Clock banner + promoted-slot payment screen
- [x] Live whale feed + vault split shown in HUD/Bunker
- [x] Syndicate rules: tiles, citadel, 60/40 fees, harvest, culling, survivor weight (tested)
- [x] Tactical War Map page (practice claims)
- [ ] Paid tile claims in GRAM via TonConnect — needs marketing wallet address
- [x] TON/GRAM staking — Tonstakers (~13% reference APY + live feed) & Yield Intelligence Matrix vs $LOCKET 3% GRAM reflections (`EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq`) in Bunker (tested)
- [ ] AI harvest/culling execution — needs market price feed for RSI
- [x] War Map → Coin Board synergy: live Citadel Dominance boosts season points (tested)
- [x] Recon report on return, Rally-your-squad share, map tap/capture sounds

- [x] 12-race animal factions: roster, faction standings ladder, sector wording across UI/alerts/share

## War On Memecoins rebrand & completion
- [x] Rebrand to War On Memecoins (titles, share text, TonConnect manifest, package name, README, top bar)
- [x] Syndicate browse cards show X / TG / DC chips and Verified Dev badge
- [x] KOL Cabals leaderboard tab (reputation + socials + Verified Dev + members)
- [x] War Map zones carry memecoin-lore names (Doge Den, Pepe Swamps, Bonk Citadel…)
- [x] DEX venue badges on Whale Radar feed and battle preview quotes
- [x] Faction home-coin perk: +10% season points at settlement, shown in battle preview
- [x] Syndicate pacts: propose / accept / decline / withdraw, broken on strike (Oathbreaker)
- [x] Mobile check at 360×599 and 390×844: no sideways scroll, title fits
- [ ] Telegram bot handle / X account still @waronnations — rename needs the new bot and accounts
- [ ] Database views game.syndicates / game.syndicate_members (code still uses nation tables)

## Omni-Market release (production brief)
- [x] M1 anti-rug admission rules (launchpad whitelist, fixed supply, dead dev key, 100% LP burn/lock, DeDust→STON.fi v2 priority) — `src/lib/dex/launchpad-filter.ts`, tested
- [ ] M1 wire admission into Coin Board + proof chips — needs per-launchpad factory addresses and LP-lock contract list
- [x] M2 0.35% partner fee on in-game swaps (on when SWAP_PARTNER_ADDRESS is set) + Locket reactor math, tested
- [ ] M2 Reactor Core HUD + reflection crediting — needs the $LOCKET jetton address and treasury wallet
- [ ] M3 retire ClaimTreasury, WarVault circuit breaker, multi-token Claim Center — contract redeploy needed
- [ ] M4 $PUTYA seal + bond slashing on rekt calls (rules exist in src/lib/calls)
- [x] M5 16 Cabals seeded, guest-safe syndicate browsing (already in place)
- [ ] M5 Cabal socials, 360px audit, haptics/SFX pass

## Command Center & Reactor Preview
- [x] Yield Intelligence Matrix in Bunker comparing Tonstakers staking (~13% APY) vs live $LOCKET 3% GRAM reflections (`src/lib/bunker/yield-matrix.ts`, tested)
- [x] Living Locket Reactor Intro replacing static 3-slide Putya intro (`src/components/intro/IntroSequence.tsx`, orbiting Jettons, double-systole heartbeat + audio/haptics, Replay Intro in Commander Dossier)
- [x] Unified Single-Page Command Center with always-mounted Coin Board + 5-button Sticky Bottom Tactical Dock (`TacticalBottomDock.tsx`, `CommandModuleModal.tsx`)
- [x] Citadel Bunker 33/33/33 Tripartite Fee Split & Satellite Registry architecture preview in `ReactorCoreCard.tsx`
- [ ] On-chain Citadel Bunker & Satellite Registry Tact contract deployment (awaiting contract deploy + production keys)

## Expansion completion status
- $1 earned-USD minimum confirmed and represented in the new claim policy/presentation; not applied to legacy multi-asset claims (different ledger).
- New Battlefield, Coin War, War Room desk and evidence-only Treasury are reachable from home; preserved legacy payments are NOT migrated to the new revenue splitter.
- Credits ran out during this expansion. Complete the remaining integrations above before calling this a self-sustaining production economy.
