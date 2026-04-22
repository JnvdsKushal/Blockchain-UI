const BASE_B =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_CHAIN_B_API) ||
  "http://localhost:8001";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MintedTransaction {
  id: string;
  receiver: string;
  amount: number;
  message: string;
  source_tx_hash: string;
  mint_hash: string;
  timestamp: number;
}

export interface ReceivedDataResponse {
  count: number;
  total_minted: number;
  data: MintedTransaction[];
}

export interface ChainBBalance {
  address: string;
  balance: number;
  chain: string;
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** GET /balance/:address  →  balance + chain label */
export async function getBalanceChainB(address: string): Promise<number> {
  const res = await fetch(`${BASE_B}/balance/${encodeURIComponent(address)}`);
  if (!res.ok) throw new Error(`Chain B balance fetch failed: ${res.status}`);
  const data: ChainBBalance = await res.json();
  return data.balance ?? 0;
}

/**
 * GET /received-data
 * Returns all minted transactions on Chain B together with the running total.
 */
export async function getMintedAssets(): Promise<MintedTransaction[]> {
  const res = await fetch(`${BASE_B}/received-data`);
  if (!res.ok) throw new Error(`Chain B received-data fetch failed: ${res.status}`);
  const data: ReceivedDataResponse = await res.json();
  return data.data ?? [];
}

/** GET /received-data  →  full response including total_minted */
export async function getReceivedDataFull(): Promise<ReceivedDataResponse> {
  const res = await fetch(`${BASE_B}/received-data`);
  if (!res.ok) throw new Error(`Chain B received-data fetch failed: ${res.status}`);
  return res.json();
}

/** GET /stats */
export async function getChainBStats(): Promise<Record<string, unknown>> {
  const res = await fetch(`${BASE_B}/stats`);
  if (!res.ok) throw new Error(`Chain B stats fetch failed: ${res.status}`);
  return res.json();
}