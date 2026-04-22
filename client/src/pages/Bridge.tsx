import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Zap,
  AlertCircle,
  RefreshCw,
  Activity,
  Lock,
  Coins,
  ArrowRight,
  Wallet,
  Radio,
} from "lucide-react";
import { useState, useCallback, useEffect, useRef } from "react";
import WalletConnect from "@/components/bridge/WalletConnect";
import NetworkStatus from "@/components/bridge/NetworkStatus";
import { useChain } from "@/contexts/ChainContext";

// ── Config ────────────────────────────────────────────────────────────────────
const RELAYER_URL: string =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_RELAYER_URL) ||
  "http://localhost:8002";

const CHAIN_A_URL = "http://localhost:8000";
const CHAIN_B_URL = "http://localhost:8001";

// ── Demo accounts ─────────────────────────────────────────────────────────────
const DEMO_ACCOUNTS = [
  { address: "assets1" },
  { address: "assets2" },
  { address: "assets3" },
];

// ── Types ─────────────────────────────────────────────────────────────────────
type RelayStatus = "pending" | "relaying" | "minted" | "failed";
type LiveStatus = "idle" | "locking" | "relaying" | "minted" | "failed";

interface RelayLock {
  lockId: string;
  sender: string;
  amount: string;
  status: RelayStatus;
  txHashB?: string;
  error?: string;
}

interface ChainATx {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  message: string;
  timestamp: number;
  hash: string;
  tx_type: string;
}

interface ChainBTx {
  id: string;
  receiver: string;
  amount: number;
  message: string;
  source_tx_hash: string;
  mint_hash: string;
  timestamp: number;
}

interface Balance {
  address: string;
  balance: number;
}

// ── Steps ─────────────────────────────────────────────────────────────────────
const steps = [
  { label: "Lock Confirmed on Chain A", icon: CheckCircle2, color: "green" },
  { label: "Relayer Detected Lock Event", icon: Zap, color: "yellow" },
  { label: "Mint Submitted on Chain B", icon: Clock, color: "blue" },
  { label: "Tokens Minted on Chain B", icon: CheckCircle2, color: "green" },
];

function statusToStep(status: RelayStatus | null): number {
  switch (status) {
    case "pending":  return 0;
    case "relaying": return 2;
    case "minted":   return 3;
    default:         return -1;
  }
}

// ── Poll helpers ──────────────────────────────────────────────────────────────
async function pollRelayStatus(lockId: string): Promise<RelayLock | null> {
  try {
    const res = await fetch(`${RELAYER_URL}/status/${encodeURIComponent(lockId)}`);
    if (!res.ok) return null;
    return (await res.json()) as RelayLock;
  } catch {
    return null;
  }
}

async function fetchChainATxs(): Promise<ChainATx[]> {
  try {
    const res = await fetch(`${CHAIN_A_URL}/transactions`);
    const data = await res.json();
    return (data.transactions ?? []).reverse();
  } catch {
    return [];
  }
}

async function fetchChainBTxs(): Promise<ChainBTx[]> {
  try {
    const res = await fetch(`${CHAIN_B_URL}/received-data`);
    const data = await res.json();
    return (data.data ?? []).reverse();
  } catch {
    return [];
  }
}

async function fetchBalance(baseUrl: string, address: string): Promise<number | null> {
  try {
    const res = await fetch(`${baseUrl}/balance/${address}`);
    if (!res.ok) return null;
    const data: Balance = await res.json();
    return data.balance ?? null;
  } catch {
    return null;
  }
}

// ── Truncate hash ─────────────────────────────────────────────────────────────
function short(hash: string, n = 8) {
  if (!hash || hash.length <= n * 2 + 3) return hash;
  return `${hash.slice(0, n)}…${hash.slice(-n)}`;
}

// ── Status Badge ──────────────────────────────────────────────────────────────
function LiveStatusBadge({ status }: { status: LiveStatus }) {
  const config: Record<LiveStatus, { label: string; dot: string; text: string; bg: string }> = {
    idle:     { label: "Idle",      dot: "bg-gray-500",   text: "text-gray-400",  bg: "bg-gray-500/10 border-gray-500/20" },
    locking:  { label: "Locking…",  dot: "bg-yellow-400", text: "text-yellow-400",bg: "bg-yellow-500/10 border-yellow-500/20" },
    relaying: { label: "Relaying…", dot: "bg-blue-400",   text: "text-blue-400",  bg: "bg-blue-500/10 border-blue-500/20" },
    minted:   { label: "Minted ✓",  dot: "bg-green-400",  text: "text-green-400", bg: "bg-green-500/10 border-green-500/20" },
    failed:   { label: "Failed ✗",  dot: "bg-red-500",    text: "text-red-400",   bg: "bg-red-500/10 border-red-500/20" },
  };
  const c = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${c.bg} ${c.text}`}>
      <span className={`w-2 h-2 rounded-full ${c.dot} ${status !== "idle" && status !== "minted" && status !== "failed" ? "animate-pulse" : ""}`} />
      {c.label}
    </span>
  );
}

// ── Balance Card ──────────────────────────────────────────────────────────────
function BalanceCard({
  label,
  address,
  balance,
  color,
  chain,
}: {
  label: string;
  address: string;
  balance: number | null;
  color: "cyan" | "green";
  chain: string;
}) {
  const border = color === "cyan" ? "border-cyan-500/20" : "border-green-500/20";
  const textColor = color === "cyan" ? "text-cyan-400" : "text-green-400";
  const bg = color === "cyan" ? "bg-cyan-500/5" : "bg-green-500/5";

  return (
    <div className={`rounded-xl p-4 border ${border} ${bg}`}>
      <div className="flex items-center gap-2 mb-2">
        <Wallet className={`w-3.5 h-3.5 ${textColor}`} />
        <span className={`text-xs font-semibold uppercase tracking-wider ${textColor}`}>{label}</span>
      </div>
      <p className={`font-mono text-xs mb-1 ${textColor} opacity-60`}>{address}</p>
      <p className="text-xs text-gray-500 mb-1">{chain}</p>
      <p className="text-2xl font-bold text-white font-mono">
        {balance === null ? (
          <span className="text-gray-600 text-sm">fetching…</span>
        ) : (
          <>{balance.toLocaleString()} <span className="text-sm text-gray-400">tokens</span></>
        )}
      </p>
    </div>
  );
}

// ── Transaction Trace ─────────────────────────────────────────────────────────
function TransactionTrace({
  txHashA,
  txHashB,
  lockId,
  amount,
  sender,
  receiver,
  token,
}: {
  txHashA: string;
  txHashB: string;
  lockId: string;
  amount: string;
  sender: string;
  receiver: string;
  token: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-white/10 bg-black/40 overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-3 border-b border-white/5 flex items-center justify-between">
        <span className="text-xs font-semibold text-white uppercase tracking-widest">Transaction Trace</span>
        <span className="text-xs text-green-400 font-semibold">✓ Complete</span>
      </div>

      {/* Trace row */}
      <div className="p-5 flex flex-col md:flex-row items-stretch md:items-center gap-3">

        {/* Chain A */}
        <div className="flex-1 rounded-lg border border-cyan-500/25 bg-cyan-500/5 p-4 space-y-2">
          <div className="flex items-center gap-2 mb-1">
            <Lock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Chain A — Lock</span>
          </div>
          <p className="text-xs text-gray-400">Sender: <span className="text-white font-mono">{sender}</span></p>
          <p className="text-xs text-gray-400">Amount: <span className="text-white font-semibold">{amount} {token}</span></p>
          <div>
            <p className="text-[10px] text-gray-600 uppercase tracking-wider mb-0.5">Tx Hash</p>
            <p className="font-mono text-[11px] text-cyan-300 break-all">{txHashA || "—"}</p>
          </div>
        </div>

        {/* Arrow */}
        <div className="flex flex-row md:flex-col items-center justify-center gap-1 px-2">
          <div className="flex-1 md:flex-none h-px md:h-8 md:w-px bg-purple-500/40 md:bg-purple-500/40" />
          <div className="w-7 h-7 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center shrink-0">
            <ArrowRight className="w-3 h-3 text-purple-400 hidden md:block" />
            <ArrowRight className="w-3 h-3 text-purple-400 md:hidden rotate-90" />
          </div>
          <div className="flex-1 md:flex-none h-px md:h-8 md:w-px bg-purple-500/40" />
        </div>

        {/* Bridge */}
        <div className="rounded-lg border border-purple-500/25 bg-purple-500/5 p-4 space-y-2 min-w-[140px]">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">Relayer</span>
          </div>
          <p className="text-xs text-gray-400">Lock ID</p>
          <p className="font-mono text-[11px] text-purple-300 break-all">{lockId ? short(lockId, 6) : "—"}</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
            <span className="text-[10px] text-green-400">relayed</span>
          </div>
        </div>

        {/* Arrow */}
        <div className="flex flex-row md:flex-col items-center justify-center gap-1 px-2">
          <div className="flex-1 md:flex-none h-px md:h-8 md:w-px bg-green-500/40" />
          <div className="w-7 h-7 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center shrink-0">
            <ArrowRight className="w-3 h-3 text-green-400 hidden md:block" />
            <ArrowRight className="w-3 h-3 text-green-400 md:hidden rotate-90" />
          </div>
          <div className="flex-1 md:flex-none h-px md:h-8 md:w-px bg-green-500/40" />
        </div>

        {/* Chain B */}
        <div className="flex-1 rounded-lg border border-green-500/25 bg-green-500/5 p-4 space-y-2">
          <div className="flex items-center gap-2 mb-1">
            <Coins className="w-3.5 h-3.5 text-green-400" />
            <span className="text-xs font-bold text-green-400 uppercase tracking-wider">Chain B — Mint</span>
          </div>
          <p className="text-xs text-gray-400">Receiver: <span className="text-white font-mono">{receiver}</span></p>
          <p className="text-xs text-gray-400">Amount: <span className="text-white font-semibold">{amount} {token}</span></p>
          <div>
            <p className="text-[10px] text-gray-600 uppercase tracking-wider mb-0.5">Tx Hash</p>
            <p className="font-mono text-[11px] text-green-300 break-all">{txHashB || "—"}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Bridge() {
  const {
    accounts: ctxAccounts,
    selectedAccount,
    setSelectedAccount,
    isWalletConnected,
    chainAStatus,
    chainBStatus,
  } = useChain();

  // Merge context accounts with demo accounts (deduplicate by address)
  const accounts = (() => {
    const seen = new Set(ctxAccounts.map((a) => a.address));
    return [
      ...ctxAccounts,
      ...DEMO_ACCOUNTS.filter((a) => !seen.has(a.address)),
    ];
  })();

  const [amount, setAmount] = useState("");
  const [selectedToken, setSelectedToken] = useState("DOT");
  const [receiver, setReceiver] = useState("assets2");
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferStep, setTransferStep] = useState(-1);
  const [bridgeStage, setBridgeStage] = useState(0);
  const [txHashA, setTxHashA] = useState("");
  const [txHashB, setTxHashB] = useState("");
  const [activeLockId, setActiveLockId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>("idle");

  // Live tx lists
  const [chainATxs, setChainATxs] = useState<ChainATx[]>([]);
  const [chainBTxs, setChainBTxs] = useState<ChainBTx[]>([]);
  const [txLoading, setTxLoading] = useState(false);

  // Balances
  const [balanceA, setBalanceA] = useState<number | null>(null);
  const [balanceB, setBalanceB] = useState<number | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const txPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const balancePollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollRef.current !== null) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  // ── Live balance refresh (every 2s) ───────────────────────────────────────
  const effectiveSender = selectedAccount ?? { address: accounts[0]?.address ?? "" };

  const refreshBalances = useCallback(async () => {
    const senderAddr = effectiveSender.address || "assets1";
    const [a, b] = await Promise.all([
      fetchBalance(CHAIN_A_URL, senderAddr),
      fetchBalance(CHAIN_B_URL, receiver),
    ]);
    setBalanceA(a);
    setBalanceB(b);
  }, [effectiveSender.address, receiver]);

  useEffect(() => {
    refreshBalances();
    balancePollRef.current = setInterval(refreshBalances, 2000);
    return () => {
      if (balancePollRef.current) clearInterval(balancePollRef.current);
    };
  }, [refreshBalances]);

  // ── Live tx refresh (every 2 s) ───────────────────────────────────────────
  const refreshTxs = useCallback(async () => {
    const [a, b] = await Promise.all([fetchChainATxs(), fetchChainBTxs()]);
    setChainATxs(a);
    setChainBTxs(b);
  }, []);

  useEffect(() => {
    refreshTxs();
    txPollRef.current = setInterval(refreshTxs, 2000);
    return () => {
      if (txPollRef.current) clearInterval(txPollRef.current);
    };
  }, [refreshTxs]);

  // ── Relay status polling ──────────────────────────────────────────────────
  useEffect(() => {
    if (!activeLockId || done) return;

    setTransferStep(1);
    setBridgeStage(2);
    setLiveStatus("relaying");

    pollRef.current = setInterval(async () => {
      const relay = await pollRelayStatus(activeLockId);
      if (!relay) return;

      const step = statusToStep(relay.status);
      setTransferStep(step);

      if (relay.status === "relaying") {
        setBridgeStage(3);
        setLiveStatus("relaying");
      }

      if (relay.status === "minted") {
        setBridgeStage(4);
        setTxHashB(relay.txHashB ?? "");
        setDone(true);
        setIsTransferring(false);
        setLiveStatus("minted");
        stopPolling();
      }

      if (relay.status === "failed") {
        setError(`Relayer failed: ${relay.error ?? "unknown error"}`);
        setIsTransferring(false);
        setLiveStatus("failed");
        stopPolling();
      }
    }, 2000);

    return stopPolling;
  }, [activeLockId, done]);

  useEffect(() => () => stopPolling(), []);

  // ── Lock on Chain A ───────────────────────────────────────────────────────
  const handleTransfer = useCallback(async () => {
    if (!amount || isTransferring) return;

    const sender = selectedAccount ?? { address: accounts[0]?.address ?? "assets1" };

    if (!isWalletConnected || !sender.address) {
      setError("Wallet not connected");
      return;
    }

    setError("");
    setDone(false);
    setIsTransferring(true);
    setTransferStep(0);
    setBridgeStage(1);
    setTxHashA("");
    setTxHashB("");
    setActiveLockId(null);
    setLiveStatus("locking");

    try {
      const res = await fetch(`${CHAIN_A_URL}/lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: sender.address,
          receiver,
          amount: Number(amount),
          message: "bridge transfer",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.message || "Lock failed");
      }

      const lockId: string = data.lock_id ?? data.tx_hash;
      setTxHashA(data.tx_hash ?? lockId);
      setActiveLockId(lockId);

      alert(`Bridging ${amount} ${selectedToken} from ${sender.address} → ${receiver}`);
      setTransferStep(1);
      setBridgeStage(2);
      setLiveStatus("relaying");
    } catch (err: any) {
      console.error(err);
      setError(err.message);
      setIsTransferring(false);
      setLiveStatus("failed");
    }
  }, [amount, isTransferring, selectedAccount, isWalletConnected, receiver, accounts, selectedToken]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-blue-950/10 to-black pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4">

        {/* ── Header ── */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-10 flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold text-white">Cross-Chain Bridge</h1>
            <p className="text-gray-400">Transfer assets between chains — lock on A, mint on B</p>
          </div>
          <LiveStatusBadge status={liveStatus} />
        </motion.div>

        {/* ── Live Balances ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 gap-4 mb-6"
        >
          <BalanceCard
            label="Chain A Balance"
            address={effectiveSender.address || "assets1"}
            balance={balanceA}
            color="cyan"
            chain="localhost:8000"
          />
          <BalanceCard
            label="Chain B Balance"
            address={receiver}
            balance={balanceB}
            color="green"
            chain="localhost:8001"
          />
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Sidebar ── */}
          <div className="space-y-6">
            <WalletConnect />
            <NetworkStatus chainAStatus={chainAStatus} chainBStatus={chainBStatus} />
          </div>

          {/* ── Main ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* ── Bridge Transfer Card ── */}
            <Card className="p-8 bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white">Bridge Transfer</h2>
                <LiveStatusBadge status={liveStatus} />
              </div>

              {/* Error */}
              {error && (
                <div className="flex gap-3 p-4 mb-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              {/* Transaction Trace — shown after success */}
              <AnimatePresence>
                {done && txHashA && (
                  <div className="mb-6">
                    <TransactionTrace
                      txHashA={txHashA}
                      txHashB={txHashB}
                      lockId={activeLockId ?? ""}
                      amount={amount}
                      sender={effectiveSender.address}
                      receiver={receiver}
                      token={selectedToken}
                    />
                  </div>
                )}
              </AnimatePresence>

              <div className="space-y-4">

                {/* ── From / To ── */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-black/30 border border-cyan-500/20">
                    <p className="text-xs text-cyan-400/70 mb-1">From</p>
                    <p className="text-sm text-white font-medium">Chain A</p>
                    <p className="text-xs text-cyan-400 font-mono truncate">
                      {effectiveSender.address || "—"}
                    </p>
                    <p className="text-xs text-gray-500">http://localhost:8000</p>
                  </div>
                  <div className="p-3 rounded-lg bg-black/30 border border-green-500/20">
                    <p className="text-xs text-green-400/70 mb-1">To</p>
                    <p className="text-sm text-white font-medium">Chain B</p>
                    <p className="text-xs text-green-400 font-mono truncate">{receiver}</p>
                    <p className="text-xs text-gray-500">http://localhost:8001</p>
                  </div>
                </div>

                {/* ── Sender ── */}
                <div className="space-y-1">
                  <label className="text-xs text-gray-400 uppercase tracking-wider">
                    Sender (Chain A)
                  </label>
                  <select
                    value={effectiveSender.address}
                    onChange={(e) => setSelectedAccount({ address: e.target.value })}
                    className="w-full p-3 rounded-lg bg-black/40 border border-white/10 text-white outline-none"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.address} value={acc.address}>
                        {acc.address}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ── Receiver ── */}
                <div className="space-y-1">
                  <label className="text-xs text-gray-400 uppercase tracking-wider">
                    Receiver (Chain B)
                  </label>
                  <select
                    value={receiver}
                    onChange={(e) => setReceiver(e.target.value)}
                    className="w-full p-3 rounded-lg bg-black/40 border border-white/10 text-white outline-none"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.address} value={acc.address}>
                        {acc.address}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ── Token ── */}
                <div className="space-y-1">
                  <label className="text-xs text-gray-400 uppercase tracking-wider">Token</label>
                  <select
                    value={selectedToken}
                    onChange={(e) => setSelectedToken(e.target.value)}
                    className="w-full p-3 rounded-lg bg-black/40 border border-white/10 text-white outline-none"
                  >
                    <option value="DOT">Polkadot (DOT)</option>
                    <option value="USDC">USD Coin (USDC)</option>
                    <option value="ETH">Ethereum (ETH)</option>
                  </select>
                </div>

                {/* ── Amount ── */}
                <div className="space-y-1">
                  <label className="text-xs text-gray-400 uppercase tracking-wider">Amount</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.0000"
                      disabled={isTransferring}
                      className="w-full p-3 rounded-lg bg-black/40 border border-white/10 text-white placeholder-gray-600 outline-none disabled:opacity-50"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                      {selectedToken}
                    </span>
                  </div>
                </div>

                {/* ── Warnings ── */}
                {!isWalletConnected && (
                  <p className="text-xs text-yellow-400">⚠ Connect your wallet to enable transfers</p>
                )}
                {isWalletConnected && chainAStatus !== "connected" && (
                  <p className="text-xs text-yellow-400">⚠ Waiting for Chain A to connect…</p>
                )}
                {isWalletConnected && chainBStatus !== "connected" && (
                  <p className="text-xs text-yellow-400">⚠ Waiting for Chain B to connect…</p>
                )}

                {/* ── Sender display ── */}
                {effectiveSender.address && (
                  <div className="p-3 rounded-lg bg-black/30 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Sender</p>
                    <p className="text-sm text-green-400 font-mono break-all">
                      {effectiveSender.address}
                    </p>
                  </div>
                )}

                {/* ── CTA ── */}
                <Button
                  onClick={handleTransfer}
                  disabled={
                    !amount ||
                    isTransferring ||
                    !isWalletConnected ||
                    chainAStatus !== "connected" ||
                    chainBStatus !== "connected"
                  }
                  className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isTransferring ? (
                    <><Zap className="w-4 h-4 mr-2 animate-spin" />Bridging…</>
                  ) : (
                    <><ArrowRightLeft className="w-4 h-4 mr-2" />Lock & Bridge</>
                  )}
                </Button>
              </div>
            </Card>

            {/* ── Transfer Progress ── */}
            <AnimatePresence>
              {(isTransferring || done) && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <Card className="p-8 bg-white/5 border border-white/10">
                    <h3 className="text-lg font-bold text-white mb-6">Transfer Progress</h3>
                    <div className="space-y-4">
                      {steps.map((step, index) => {
                        const Icon = step.icon;
                        const isCompleted = index <= transferStep;
                        const isActive = index === transferStep && isTransferring;
                        return (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-center gap-4"
                          >
                            <motion.div
                              animate={{
                                scale: isActive ? 1.1 : 1,
                                boxShadow: isActive
                                  ? "0 0 20px rgba(0,217,255,0.5)"
                                  : "none",
                              }}
                              className={`p-3 rounded-full shrink-0 border ${
                                isCompleted
                                  ? "bg-green-500/20 border-green-500/30"
                                  : "bg-gray-600/20 border-gray-600/30"
                              }`}
                            >
                              <Icon
                                className={`w-5 h-5 ${
                                  isCompleted ? "text-green-400" : "text-gray-400"
                                }`}
                              />
                            </motion.div>
                            <p
                              className={`flex-1 font-medium ${
                                isCompleted ? "text-white" : "text-gray-500"
                              }`}
                            >
                              {step.label}
                            </p>
                            {isCompleted && (
                              <motion.span
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="text-green-400 font-bold"
                              >
                                ✓
                              </motion.span>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>

                    <div className="mt-6 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Overall Progress</span>
                        <span className="text-cyan-400 font-semibold">
                          {transferStep < 0
                            ? 0
                            : Math.round(((transferStep + 1) / steps.length) * 100)}
                          %
                        </span>
                      </div>
                      <div className="h-2 bg-black/30 rounded-full overflow-hidden border border-white/10">
                        <motion.div
                          className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                          initial={{ width: 0 }}
                          animate={{
                            width:
                              transferStep < 0
                                ? "0%"
                                : `${((transferStep + 1) / steps.length) * 100}%`,
                          }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Flow Diagram ── */}
            <Card className="p-8 bg-white/5 border border-white/10">
              <h3 className="text-lg font-bold text-white mb-6">Cross-Chain Transfer Flow</h3>
              <div className="flex items-center">
                {[
                  { stage: 1, label: "Lock Asset", sub: "Chain A :8000", Icon: Lock, activeColor: "text-cyan-400", activeBg: "bg-cyan-500/20 border-cyan-500/40", activeShadow: "0 0 20px rgba(34,211,238,0.4)" },
                  { stage: 2, label: "Relayer", sub: "Event Listener", Icon: Activity, activeColor: "text-purple-400", activeBg: "bg-purple-500/20 border-purple-500/40", activeShadow: "0 0 20px rgba(168,85,247,0.4)" },
                  { stage: 3, label: "Mint Tokens", sub: "Chain B :8001", Icon: Coins, activeColor: "text-green-400", activeBg: "bg-green-500/20 border-green-500/40", activeShadow: "0 0 20px rgba(34,197,94,0.4)" },
                ].map((item, i, arr) => (
                  <div key={item.stage} className="flex items-center flex-1">
                    <div className="text-center flex-1">
                      <motion.div
                        animate={{
                          boxShadow:
                            bridgeStage === item.stage
                              ? item.activeShadow
                              : "none",
                        }}
                        className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto border transition-colors duration-500 ${
                          bridgeStage > item.stage
                            ? "bg-green-500/30 border-green-500/50"
                            : bridgeStage === item.stage
                            ? item.activeBg
                            : "bg-black/40 border-white/10"
                        }`}
                      >
                        {bridgeStage > item.stage ? (
                          <span className="text-green-400 font-bold text-lg">✓</span>
                        ) : (
                          <item.Icon
                            className={`w-6 h-6 ${
                              bridgeStage === item.stage
                                ? item.activeColor
                                : "text-gray-500"
                            }`}
                          />
                        )}
                      </motion.div>
                      <p
                        className={`mt-2 text-sm font-medium transition-colors duration-500 ${
                          bridgeStage >= item.stage ? "text-white" : "text-gray-500"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-gray-400">{item.sub}</p>
                    </div>
                    {i < arr.length - 1 && (
                      <motion.div
                        className="h-0.5 flex-1 mx-2"
                        animate={{
                          backgroundColor:
                            bridgeStage > item.stage
                              ? "rgba(34,197,94,0.5)"
                              : "rgba(75,85,99,0.4)",
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* ── Live Transaction Views ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Chain A locks */}
              <Card className="p-6 bg-white/5 border border-cyan-500/15">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-sm font-bold text-cyan-300">Chain A — Locks</h3>
                  </div>
                  <button
                    onClick={() => { setTxLoading(true); refreshTxs().finally(() => setTxLoading(false)); }}
                    className="text-gray-500 hover:text-white transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${txLoading ? "animate-spin" : ""}`} />
                  </button>
                </div>

                {chainATxs.length === 0 ? (
                  <p className="text-xs text-gray-600 text-center py-6">No transactions yet</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {chainATxs.map((tx) => (
                      <motion.div
                        key={tx.id}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3 rounded-lg bg-black/30 border border-cyan-500/10 text-xs space-y-1"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-cyan-400 font-mono">{tx.sender}</span>
                          <span className="text-gray-500">→</span>
                          <span className="text-blue-400 font-mono">{tx.receiver}</span>
                        </div>
                        <div className="flex justify-between text-gray-400">
                          <span className="font-semibold text-white">{tx.amount} tokens</span>
                          <span className="uppercase text-yellow-400/80 text-[10px]">{tx.tx_type}</span>
                        </div>
                        <p className="text-gray-600 font-mono truncate">{short(tx.hash)}</p>
                        <p className="text-gray-600">
                          {new Date(tx.timestamp * 1000).toLocaleTimeString()}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Chain B mints */}
              <Card className="p-6 bg-white/5 border border-green-500/15">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Coins className="w-4 h-4 text-green-400" />
                    <h3 className="text-sm font-bold text-green-300">Chain B — Mints</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Radio className="w-3 h-3 text-green-400 animate-pulse" />
                    <span className="text-[10px] text-green-400">live</span>
                  </div>
                </div>

                {chainBTxs.length === 0 ? (
                  <p className="text-xs text-gray-600 text-center py-6">No minted assets yet</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {chainBTxs.map((tx) => (
                      <motion.div
                        key={tx.id}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3 rounded-lg bg-black/30 border border-green-500/10 text-xs space-y-1"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-gray-400">Receiver</span>
                          <span className="text-green-400 font-mono">{tx.receiver}</span>
                        </div>
                        <div className="flex justify-between text-gray-400">
                          <span className="font-semibold text-white">{tx.amount} tokens</span>
                          <span className="text-green-400 text-[10px] uppercase">minted</span>
                        </div>
                        <p className="text-gray-600 font-mono truncate">{short(tx.mint_hash)}</p>
                        <p className="text-gray-600">
                          {new Date(tx.timestamp * 1000).toLocaleTimeString()}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </Card>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}