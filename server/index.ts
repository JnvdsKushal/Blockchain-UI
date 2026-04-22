// Install deps first:  npm install @polkadot/api @polkadot/util-crypto express cors
// Install dev deps:    npm install -D @types/express @types/cors @types/node ts-node typescript

import { ApiPromise, WsProvider, Keyring } from "@polkadot/api";
import { cryptoWaitReady } from "@polkadot/util-crypto";
import express, { Request, Response } from "express";
import cors from "cors";

// ── Config ────────────────────────────────────────────────────────────────────
const CHAIN_A_WS   = process.env.CHAIN_A_WS   ?? "ws://127.0.0.1:9944";
const CHAIN_B_WS   = process.env.CHAIN_B_WS   ?? "ws://127.0.0.1:9955";
const RELAYER_PORT = Number(process.env.RELAYER_PORT ?? 8002);
const RELAYER_SEED = process.env.RELAYER_SEED  ?? "//Alice";

// ── State ─────────────────────────────────────────────────────────────────────
interface PendingLock {
  lockId: string;
  sender: string;
  amount: string;
  blockHash: string;
  status: "pending" | "relaying" | "minted" | "failed";
  txHashB?: string;
  error?: string;
  timestamp: number;
}

const pendingLocks = new Map<string, PendingLock>();

// ── Express ───────────────────────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

app.get("/status/:lockId", (req: Request, res: Response) => {
  const lock = pendingLocks.get(req.params.lockId);
  if (!lock) return res.status(404).json({ error: "Lock not found" });
  return res.json(lock);
});

app.get("/locks", (_req: Request, res: Response) => {
  return res.json(Array.from(pendingLocks.values()));
});

// ── Relayer Core ──────────────────────────────────────────────────────────────
async function startRelayer(): Promise<void> {
  await cryptoWaitReady();

  console.log(`[Relayer] Connecting to Chain A @ ${CHAIN_A_WS} …`);
  const providerA = new WsProvider(CHAIN_A_WS);
  const apiA = await ApiPromise.create({ provider: providerA });

  console.log(`[Relayer] Connecting to Chain B @ ${CHAIN_B_WS} …`);
  const providerB = new WsProvider(CHAIN_B_WS);
  const apiB = await ApiPromise.create({ provider: providerB });

  const keyring = new Keyring({ type: "sr25519" });
  const relayerAccount = keyring.addFromUri(RELAYER_SEED);
  console.log(`[Relayer] Relayer/sudo account: ${relayerAccount.address}`);

  // Subscribe to every finalised block on Chain A
  await apiA.rpc.chain.subscribeFinalizedHeads(async (header) => {
    const blockHash = header.hash;
    const events = await apiA.query.system.events.at(blockHash) as any;

    for (const record of events) {
      const { event } = record;

      const isLockEvent =
        (event.section === "palletLock" || event.section === "pallet_lock") &&
        (event.method === "AssetLocked" || event.method === "asset_locked");

      if (!isLockEvent) continue;

      // Event data: [sender: AccountId, amount: Balance, lock_id: u64]
      const [senderRaw, amountRaw, lockIdRaw] = event.data;
      const sender  = senderRaw.toString();
      const amount  = amountRaw.toString();
      const lockId  = lockIdRaw.toString();

      if (pendingLocks.has(lockId)) {
        console.log(`[Relayer] lockId=${lockId} already processed — skipping.`);
        continue;
      }

      const lock: PendingLock = {
        lockId,
        sender,
        amount,
        blockHash: blockHash.toString(),
        status: "pending",
        timestamp: Date.now(),
      };
      pendingLocks.set(lockId, lock);
      console.log(`[Relayer] ⚡ AssetLocked  lockId=${lockId}  sender=${sender}  amount=${amount}`);

      processMint(apiB, relayerAccount, lock).catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[Relayer] processMint failed for lockId=${lockId}:`, msg);
        lock.status = "failed";
        lock.error  = msg;
        pendingLocks.set(lockId, lock);
      });
    }
  });

  console.log(`[Relayer] ✓ Listening for AssetLocked events on Chain A…`);
}

async function processMint(
  apiB: ApiPromise,
  relayerAccount: ReturnType<Keyring["addFromUri"]>,
  lock: PendingLock
): Promise<void> {
  lock.status = "relaying";
  pendingLocks.set(lock.lockId, lock);
  console.log(`[Relayer] Relaying lockId=${lock.lockId} → minting on Chain B…`);

  // Resolve pallet name — try both camelCase variants
  const txApi = apiB.tx as any;
  const mintCall =
    txApi.bridgeMint?.mintAsset?.(lock.sender, lock.amount, lock.lockId) ??
    txApi.palletMint?.mintAsset?.(lock.sender, lock.amount, lock.lockId) ??
    txApi.pallet_mint?.mint_asset?.(lock.sender, lock.amount, lock.lockId);

  if (!mintCall) {
    throw new Error(
      "mintAsset not found on Chain B API. " +
      "Expected pallet name: bridgeMint, palletMint, or pallet_mint."
    );
  }

  // Wrap in sudo (Chain B pallet requires Root origin)
  const sudoCall = apiB.tx.sudo.sudo(mintCall);

  await new Promise<void>((resolve, reject) => {
    sudoCall.signAndSend(
      relayerAccount,
      ({ status, dispatchError }: any) => {
        if (dispatchError) {
          if (dispatchError.isModule) {
            const decoded = apiB.registry.findMetaError(dispatchError.asModule);
            reject(new Error(`${decoded.section}.${decoded.name}: ${decoded.docs?.join(" ") ?? ""}`));
          } else {
            reject(new Error(dispatchError.toString()));
          }
          return;
        }

        if (status.isInBlock) {
          lock.txHashB = status.asInBlock.toString();
          console.log(`[Relayer] Mint in block: ${lock.txHashB}`);
        }

        if (status.isFinalized) {
          lock.status  = "minted";
          lock.txHashB = status.asFinalized.toString();
          pendingLocks.set(lock.lockId, lock);
          console.log(`[Relayer] ✓ Minted lockId=${lock.lockId}  txB=${lock.txHashB}`);
          resolve();
        }
      }
    );
  });
}

// ── Boot ──────────────────────────────────────────────────────────────────────
app.listen(RELAYER_PORT, () => {
  console.log(`[Relayer] HTTP API → http://localhost:${RELAYER_PORT}`);
});

startRelayer().catch((err: unknown) => {
  console.error("[Relayer] Fatal:", err);
  process.exit(1);
});