// contracts/LocketCitadel.tact
// War On Memecoins — Unified Locket Citadel Contract
// Replaces WarVault + legacy WARDOG/WARCAT ClaimTreasury.
//
// Assets: native GRAM (assetId = 0), $LOCKET jetton, and USD₮ jetton only.
// Rules:
//  1. Incoming GRAM rewards are accounted 50/50 between $LOCKET buyback and
//     the active Season USD₮ War Spoils Vault.
//  2. Weekly battles feed the active Season USD₮ Vault. Closing a season
//     (Recurring Season Apocalypse) locks ONLY that season's USD₮ pool for
//     skill-earned war-spoils claims and opens seasonId + 1 with a fresh vault.
//  3. Sensitive governance actions (upgrade, signer rotation, split update,
//     emergency withdraw) require a timelocked multisig queue (48h delay).
//
// Voucher hash = cell(seasonId:uint32, assetId:uint256, amount:coins,
//                     beneficiary:address, nonce:uint64, deadline:uint32,
//                     citadel:address).hash()

import "@stdlib/ownable";
import "@stdlib/deploy";

const TON_RESERVE: Int = ton("0.5");
const JETTON_FORWARD_GAS: Int = ton("0.05");
const TIMELOCK_DELAY_SEC: Int = 172800; // 48 hours
const BPS_DENOMINATOR: Int = 10000;

// Asset IDs: 0 = native GRAM; jettons keyed by master address hash.
const ACTION_SET_SIGNER: Int = 1;
const ACTION_SET_SPLIT: Int = 2;
const ACTION_UPGRADE: Int = 3;
const ACTION_WITHDRAW: Int = 4;

message SetPaused { paused: Bool; }
message RegisterAssetWallet { assetId: Int as uint256; wallet: Address; isUsdt: Bool; isLocket: Bool; }
message RecordGramReward { amount: Int as coins; }
message CloseSeason { }

// Timelocked multisig governance (owner = multisig wallet)
message QueueGovernance {
    actionId: Int as uint64;
    actionType: Int as uint8;
    payload: Cell;
}
message CancelGovernance { actionId: Int as uint64; }
message ExecuteGovernance { actionId: Int as uint64; }

message(0x43495441) CitadelClaim {
    seasonId: Int as uint32;
    assetId: Int as uint256;
    amount: Int as coins;
    beneficiary: Address;
    nonce: Int as uint64;
    deadline: Int as uint32;
    signature: Slice; // 64-byte Ed25519 signature
}

message(0x7362d09c) JettonTransferNotification {
    queryId: Int as uint64;
    amount: Int as coins;
    sender: Address;
    forwardPayload: Slice as remaining;
}

message(0xf8a7ea5) JettonTransfer {
    queryId: Int as uint64;
    amount: Int as coins;
    destination: Address;
    responseDestination: Address?;
    customPayload: Cell?;
    forwardTonAmount: Int as coins;
    forwardPayload: Slice as remaining;
}

struct QueuedAction {
    actionType: Int as uint8;
    readyAt: Int as uint32;
    payload: Cell;
}

contract LocketCitadel with Ownable, Deployable {
    owner: Address; // Multisig governance address
    claimSigner: Int as uint256;
    paused: Bool = false;
    version: Int as uint32 = 1;

    // 50/50 GRAM reward split (immutable without 48h timelock)
    gramToLocketBps: Int as uint16 = 5000;
    gramToUsdtBps: Int as uint16 = 5000;
    gramBuybackReserve: Int as coins = 0;
    gramToUsdtReserve: Int as coins = 0;

    // Recurring Season USD₮ War Spoils Vault
    seasonId: Int as uint32 = 1;
    usdtAssetId: Int as uint256 = 0;
    locketAssetId: Int as uint256 = 0;
    activeSeasonUsdtPool: Int as coins = 0;
    closedSeasonUsdtPools: map<Int as uint32, Int as coins>;

    // Asset registry (only $LOCKET and USD₮ jetton wallets + native GRAM)
    assetWallets: map<Int as uint256, Address>;
    walletAssets: map<Address, Int as uint256>;
    balances: map<Int as uint256, Int as coins>;
    usedNonces: map<Int as uint64, Bool>;

    // Timelocked governance queue
    queuedActions: map<Int as uint64, QueuedAction>;

    init(owner: Address, claimSigner: Int as uint256) {
        self.owner = owner;
        self.claimSigner = claimSigner;
    }

    // ── Incoming Funding ──────────────────────────────────────────────────
    // Native GRAM inflow automatically accounts 50/50 between $LOCKET buyback
    // and USD₮ Season War Spoils rotation.
    receive() {
        let incoming: Int = context().value;
        if (incoming > ton("0.1")) {
            self.accountGramSplit(incoming);
        }
    }

    receive(msg: RecordGramReward) {
        self.requireOwner();
        require(msg.amount > 0, "Zero GRAM reward");
        self.accountGramSplit(msg.amount);
    }

    fun accountGramSplit(amount: Int) {
        let toLocket: Int = (amount * self.gramToLocketBps) / BPS_DENOMINATOR;
        let toUsdt: Int = amount - toLocket;
        self.gramBuybackReserve += toLocket;
        self.gramToUsdtReserve += toUsdt;
    }

    receive(msg: JettonTransferNotification) {
        let assetId: Int? = self.walletAssets.get(sender());
        if (assetId == null) { return; }
        let id: Int = assetId!!;
        let prev: Int = self.balances.get(id) ?: 0;
        self.balances.set(id, prev + msg.amount);
        // USD₮ inflows feed ONLY the currently active season's War Spoils Vault.
        if (self.usdtAssetId != 0 && id == self.usdtAssetId) {
            self.activeSeasonUsdtPool += msg.amount;
        }
    }

    // ── Asset & Season Lifecycle ──────────────────────────────────────────
    receive(msg: SetPaused) {
        self.requireOwner();
        self.paused = msg.paused;
    }

    receive(msg: RegisterAssetWallet) {
        self.requireOwner();
        require(msg.assetId != 0, "Native GRAM needs no jetton wallet");
        require(msg.isUsdt || msg.isLocket, "Only $LOCKET and USD₮ supported");
        self.assetWallets.set(msg.assetId, msg.wallet);
        self.walletAssets.set(msg.wallet, msg.assetId);
        if (msg.isUsdt) { self.usdtAssetId = msg.assetId; }
        if (msg.isLocket) { self.locketAssetId = msg.assetId; }
    }

    // Recurring Season Apocalypse: locks ONLY the current season's USD₮ vault
    // for skill-earned war-spoils claims and immediately opens Season N+1.
    receive(msg: CloseSeason) {
        self.requireOwner();
        let closedId: Int = self.seasonId;
        let pool: Int = self.activeSeasonUsdtPool;
        self.closedSeasonUsdtPools.set(closedId, pool);
        self.activeSeasonUsdtPool = 0;
        self.seasonId = closedId + 1;
    }

    // ── Timelocked Multisig Governance ────────────────────────────────────
    receive(msg: QueueGovernance) {
        self.requireOwner();
        require(self.queuedActions.get(msg.actionId) == null, "Action ID already queued");
        self.queuedActions.set(msg.actionId, QueuedAction{
            actionType: msg.actionType,
            readyAt: now() + TIMELOCK_DELAY_SEC,
            payload: msg.payload
        });
    }

    receive(msg: CancelGovernance) {
        self.requireOwner();
        self.queuedActions.set(msg.actionId, null);
    }

    receive(msg: ExecuteGovernance) {
        self.requireOwner();
        let queued: QueuedAction? = self.queuedActions.get(msg.actionId);
        require(queued != null, "Action not queued");
        let act: QueuedAction = queued!!;
        require(now() >= act.readyAt, "Timelock not elapsed");
        self.queuedActions.set(msg.actionId, null);

        let s: Slice = act.payload.beginParse();
        if (act.actionType == ACTION_SET_SIGNER) {
            self.claimSigner = s.loadUint(256);
            return;
        }
        if (act.actionType == ACTION_SET_SPLIT) {
            let locketBps: Int = s.loadUint(16);
            let usdtBps: Int = s.loadUint(16);
            require(locketBps + usdtBps == BPS_DENOMINATOR, "Split must sum to 10000 bps");
            self.gramToLocketBps = locketBps;
            self.gramToUsdtBps = usdtBps;
            return;
        }
        if (act.actionType == ACTION_UPGRADE) {
            setCode(s.loadRef());
            self.version += 1;
            return;
        }
        if (act.actionType == ACTION_WITHDRAW) {
            let assetId: Int = s.loadUint(256);
            let amount: Int = s.loadCoins();
            let to: Address = s.loadAddress();
            self.pay(assetId, amount, to);
            return;
        }
        require(false, "Unknown governance action");
    }

    // ── War Spoils Claim (player pays gas) ────────────────────────────────
    receive(msg: CitadelClaim) {
        require(!self.paused, "Citadel is paused");
        require(now() <= msg.deadline, "Voucher expired");
        require(msg.amount > 0, "Nothing to claim");
        require(self.usedNonces.get(msg.nonce) == null, "Voucher already used");
        require(sender() == msg.beneficiary, "Only beneficiary can claim");

        // USD₮ season war spoils can only be drawn from a closed season's pool.
        if (self.usdtAssetId != 0 && msg.assetId == self.usdtAssetId) {
            let seasonPool: Int = self.closedSeasonUsdtPools.get(msg.seasonId) ?: 0;
            require(seasonPool >= msg.amount, "Season USD₮ pool insufficient");
            self.closedSeasonUsdtPools.set(msg.seasonId, seasonPool - msg.amount);
        }

        let hash: Int = beginCell()
            .storeUint(msg.seasonId, 32)
            .storeUint(msg.assetId, 256)
            .storeCoins(msg.amount)
            .storeAddress(msg.beneficiary)
            .storeUint(msg.nonce, 64)
            .storeUint(msg.deadline, 32)
            .storeAddress(myAddress())
            .endCell()
            .hash();
        require(checkSignature(hash, msg.signature, self.claimSigner), "Bad signature");

        self.usedNonces.set(msg.nonce, true);
        self.pay(msg.assetId, msg.amount, msg.beneficiary);
    }

    fun pay(assetId: Int, amount: Int, to: Address) {
        if (assetId == 0) {
            require(myBalance() - amount >= TON_RESERVE, "Citadel GRAM reserve too low");
            send(SendParameters{
                to: to,
                value: amount,
                bounce: false,
                mode: SendIgnoreErrors,
                body: "Locket Citadel war spoils".asComment()
            });
            return;
        }
        let wallet: Address? = self.assetWallets.get(assetId);
        require(wallet != null, "Asset not registered");
        let bal: Int = self.balances.get(assetId) ?: 0;
        require(bal >= amount, "Citadel balance too low");
        self.balances.set(assetId, bal - amount);
        send(SendParameters{
            to: wallet!!,
            value: JETTON_FORWARD_GAS,
            bounce: true,
            mode: SendPayGasSeparately,
            body: JettonTransfer{
                queryId: now(),
                amount: amount,
                destination: to,
                responseDestination: to,
                customPayload: null,
                forwardTonAmount: 1,
                forwardPayload: beginCell().storeUint(0, 1).endCell().beginParse()
            }.toCell()
        });
    }

    // ── Getters ───────────────────────────────────────────────────────────
    get fun currentSeasonId(): Int { return self.seasonId; }
    get fun activeSeasonUsdt(): Int { return self.activeSeasonUsdtPool; }
    get fun closedSeasonUsdt(seasonId: Int): Int { return self.closedSeasonUsdtPools.get(seasonId) ?: 0; }
    get fun splitBps(): Int { return self.gramToLocketBps; }
    get fun gramBuybackPending(): Int { return self.gramBuybackReserve; }
    get fun gramToUsdtPending(): Int { return self.gramToUsdtReserve; }
    get fun nonceUsed(nonce: Int): Bool { return self.usedNonces.get(nonce) != null; }
    get fun assetBalance(assetId: Int): Int {
        if (assetId == 0) { return myBalance(); }
        return self.balances.get(assetId) ?: 0;
    }
    get fun timelockDelaySec(): Int { return TIMELOCK_DELAY_SEC; }
    get fun citadelVersion(): Int { return self.version; }
    get fun isPaused(): Bool { return self.paused; }
}