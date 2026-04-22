const BASE_A =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_CHAIN_A_API) ||
  "http://localhost:8000";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ChainATransaction {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  message: string;
  timestamp: number;
  hash: string;
  tx_type: string;
}

export interface LockResult {
  success: boolean;
  tx_hash: string;
  /** lock_id === tx_hash — used to poll /status on the bridge */
  lock_id: string;
  message: string;
  transaction?: ChainATransaction;
  error?: string;
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** GET /balance/:address  →  balance as a plain number */
export async function getBalanceChainA(address: string): Promise<number> {
  const res = await fetch(`${BASE_A}/balance/${encodeURIComponent(address)}`);
  if (!res.ok) throw new Error(`Chain A balance fetch failed: ${res.status}`);
  const data = await res.json();
  return data.balance ?? 0;
}

/**
 * POST /lock
 * Locks `amount` tokens on Chain A and returns the lock result.
 * `lock_id` in the response is the tx_hash to pass to the bridge /status poll.
 */
export async function lockOnChainA(
  sender: string,
  receiver: string,
  amount: number,
  message: string
): Promise<LockResult> {
  const res = await fetch(`${BASE_A}/lock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sender, receiver, amount, message }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || data.message || "Lock failed");
  }

  return data as LockResult;
}

/** GET /transactions  →  array of ChainATransaction (newest last) */
export async function getTransactionsChainA(): Promise<ChainATransaction[]> {
  const res = await fetch(`${BASE_A}/transactions`);
  if (!res.ok) throw new Error(`Chain A transactions fetch failed: ${res.status}`);
  const data = await res.json();
  return (data.transactions ?? []) as ChainATransaction[];
}

/** POST /fund/:address  →  credit `amount` tokens (dev helper) */
export async function fundAccountChainA(
  address: string,
  amount: number
): Promise<void> {
  await fetch(`${BASE_A}/fund/${encodeURIComponent(address)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount }),
  });
}