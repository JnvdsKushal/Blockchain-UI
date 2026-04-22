import { getTransactionsChainA, ChainATransaction } from "./chainA";
import { getMintedAssets, MintedTransaction } from "./chainB";

// ─── Types ────────────────────────────────────────────────────────────────────

/** Unified view used by the transaction table in the UI */
export interface TransactionRecord {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  message: string;
  /** tx_type from Chain A ("lock" / "transfer") or "mint" for Chain B rows */
  status: string;
  timestamp: string;
  /** Which chain originated this record */
  chain: "A" | "B";
  /** Raw tx hash (Chain A) or mint hash (Chain B) */
  hash: string;
}

// ─── Fetch helpers ─────────────────────────────────────────────────────────────

/**
 * Fetch and format all lock transactions from Chain A.
 * Newest first.
 */
export async function getTransactions(): Promise<TransactionRecord[]> {
  try {
    const raw: ChainATransaction[] = await getTransactionsChainA();

    return raw
      .map((tx) => ({
        id: tx.id,
        sender: tx.sender,
        receiver: tx.receiver,
        amount: tx.amount,
        message: tx.message,
        status: tx.tx_type,           // "lock" or "transfer"
        timestamp: new Date(tx.timestamp * 1000).toLocaleString(),
        chain: "A" as const,
        hash: tx.hash,
      }))
      .reverse();
  } catch (error) {
    console.error("[transactions] Chain A fetch error:", error);
    return [];
  }
}

/**
 * Fetch and format all minted transactions from Chain B.
 * Newest first.
 */
export async function getMintedTransactions(): Promise<TransactionRecord[]> {
  try {
    const raw: MintedTransaction[] = await getMintedAssets();

    return raw
      .map((tx) => ({
        id: tx.id,
        sender: "bridge-relayer",      // mints are initiated by the relayer
        receiver: tx.receiver,
        amount: tx.amount,
        message: tx.message,
        status: "mint",
        timestamp: new Date(tx.timestamp * 1000).toLocaleString(),
        chain: "B" as const,
        hash: tx.mint_hash,
      }))
      .reverse();
  } catch (error) {
    console.error("[transactions] Chain B fetch error:", error);
    return [];
  }
}

/**
 * Combined view — Chain A locks + Chain B mints, newest first.
 */
export async function getAllTransactions(): Promise<TransactionRecord[]> {
  const [chainA, chainB] = await Promise.allSettled([
    getTransactions(),
    getMintedTransactions(),
  ]);

  const a = chainA.status === "fulfilled" ? chainA.value : [];
  const b = chainB.status === "fulfilled" ? chainB.value : [];

  // Merge and sort by ISO timestamp descending
  return [...a, ...b].sort((x, y) =>
    new Date(y.timestamp).getTime() - new Date(x.timestamp).getTime()
  );
}