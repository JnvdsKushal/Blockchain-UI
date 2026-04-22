import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock, Coins, Activity, RefreshCw, ChevronRight, ArrowRight,
  Link2, Layers, Cpu, Clock,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────
interface ChainABlock {
  id: string;
  sender: string;
  receiver?: string;
  amount: number;
  message: string;
  timestamp: number;
  hash?: string;
  tx_type?: string;
}

interface ChainBBlock {
  id: string;
  receiver: string;
  amount: number;
  message?: string;
  source_tx_hash?: string;
  mint_hash?: string;
  timestamp: number;
}

interface RelayEvent {
  source_tx_hash?: string;
  sender?: string;
  receiver?: string;
  amount?: number;
  status?: string;
  timestamp?: number;
  error?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function short(hash: string, n = 7) {
  if (!hash || hash.length <= n * 2 + 3) return hash;
  return `${hash.slice(0, n)}…${hash.slice(-n)}`;
}

function fmtTime(ts: number) {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function timeAgo(ts: number) {
  if (!ts) return "";
  const diff = Math.floor(Date.now() / 1000 - ts);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

// ── Status pill ───────────────────────────────────────────────────────────────
function StatusPill({ status }: { status?: string }) {
  const s = (status ?? "unknown").toLowerCase();
  const map: Record<string, { bg: string; text: string }> = {
    pending:  { bg: "bg-yellow-500/15 border-yellow-500/30", text: "text-yellow-400" },
    relaying: { bg: "bg-blue-500/15 border-blue-500/30",    text: "text-blue-400" },
    minted:   { bg: "bg-green-500/15 border-green-500/30",  text: "text-green-400" },
    failed:   { bg: "bg-red-500/15 border-red-500/30",      text: "text-red-400" },
    locked:   { bg: "bg-cyan-500/15 border-cyan-500/30",    text: "text-cyan-400" },
    lock:     { bg: "bg-cyan-500/15 border-cyan-500/30",    text: "text-cyan-400" },
    unknown:  { bg: "bg-gray-500/15 border-gray-500/30",    text: "text-gray-400" },
  };
  const c = map[s] ?? map["unknown"];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase tracking-wider ${c.bg} ${c.text}`}>
      {s}
    </span>
  );
}

// ── Live Block Feed ───────────────────────────────────────────────────────────
interface LiveBlock {
  number: number;
  hash: string;
  prevHash: string;
  sender: string;
  receiver: string;
  amount: number;
  timestamp: number;
  chain: "A" | "B";
}

function LiveBlockCard({ block, isLatest }: { block: LiveBlock; isLatest: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`relative rounded-xl border overflow-hidden ${
        block.chain === "A"
          ? "border-cyan-500/30 bg-gradient-to-br from-cyan-950/30 to-black/50"
          : "border-green-500/30 bg-gradient-to-br from-green-950/30 to-black/50"
      } ${isLatest ? "ring-1 ring-cyan-400/30" : ""}`}
    >
      {isLatest && (
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
      )}

      {/* Header */}
      <div className={`flex items-center justify-between px-4 py-2.5 border-b ${
        block.chain === "A" ? "border-cyan-500/10 bg-cyan-500/5" : "border-green-500/10 bg-green-500/5"
      }`}>
        <div className="flex items-center gap-2">
          <div className={`w-6 h-6 rounded-md flex items-center justify-center text-[9px] font-bold ${
            block.chain === "A" ? "bg-cyan-500/20 text-cyan-400" : "bg-green-500/20 text-green-400"
          }`}>
            #{block.number}
          </div>
          <span className={`text-[10px] font-bold uppercase tracking-widest ${
            block.chain === "A" ? "text-cyan-400" : "text-green-400"
          }`}>
            Chain {block.chain}
          </span>
          {isLatest && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-[9px] text-green-400 font-medium">Latest</span>
            </span>
          )}
        </div>
        <span className="text-[10px] text-gray-600">{timeAgo(block.timestamp)}</span>
      </div>

      {/* Body */}
      <div className="px-4 py-3 space-y-2.5">
        {/* Hash row */}
        <div className="flex items-start gap-2">
          <span className="text-[9px] text-gray-600 uppercase tracking-wider w-10 shrink-0 pt-0.5">Hash</span>
          <span className={`font-mono text-[11px] break-all leading-tight ${
            block.chain === "A" ? "text-cyan-300" : "text-green-300"
          }`}>
            {block.hash || "—"}
          </span>
        </div>

        {/* Prev hash row with link icon */}
        <div className="flex items-start gap-2">
          <span className="text-[9px] text-gray-600 uppercase tracking-wider w-10 shrink-0 pt-0.5">Prev</span>
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <Link2 className="w-3 h-3 text-gray-600 shrink-0" />
            <span className="font-mono text-[11px] text-gray-500 truncate">
              {block.prevHash === "GENESIS" ? (
                <span className="text-purple-400/70">GENESIS</span>
              ) : (
                short(block.prevHash, 8)
              )}
            </span>
          </div>
        </div>

        {/* Transfer row */}
        <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
          <span className="font-mono text-[11px] text-cyan-300 truncate max-w-[80px]">{short(block.sender, 5)}</span>
          <ArrowRight className="w-3 h-3 text-gray-600 shrink-0" />
          <span className="font-mono text-[11px] text-blue-300 truncate max-w-[80px]">{short(block.receiver, 5)}</span>
          <span className="ml-auto font-bold text-[11px] text-white whitespace-nowrap">
            {block.amount} <span className="text-gray-500 font-normal">tok</span>
          </span>
        </div>
      </div>

      {/* Chain link connector at bottom */}
      <div className={`h-px mx-4 mb-px ${
        block.chain === "A" ? "bg-gradient-to-r from-cyan-500/20 to-transparent" : "bg-gradient-to-r from-green-500/20 to-transparent"
      }`} />
    </motion.div>
  );
}

// ── Block Card (Chain A) ──────────────────────────────────────────────────────
function ChainABlockCard({ tx, index, prevHash }: { tx: ChainABlock; index: number; prevHash: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="relative"
    >
      {index > 0 && (
        <div className="absolute left-[22px] -top-3 w-px h-3 bg-cyan-500/20" />
      )}

      <div className="rounded-xl border border-cyan-500/20 bg-gradient-to-br from-cyan-950/20 to-black/40 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 border-b border-cyan-500/10 bg-cyan-500/5">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-cyan-500/20 flex items-center justify-center">
              <span className="text-[9px] font-bold text-cyan-400">#{index + 1}</span>
            </div>
            <span className="text-xs font-bold text-cyan-300 uppercase tracking-wider">Block</span>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill status={tx.tx_type === "lock" ? "locked" : tx.tx_type} />
            <span className="text-[10px] text-gray-500">{fmtTime(tx.timestamp)}</span>
          </div>
        </div>

        <div className="px-4 py-3 space-y-2">
          <div className="flex items-start gap-2">
            <span className="text-[10px] text-gray-600 uppercase tracking-wider w-16 shrink-0 pt-0.5">Hash</span>
            <span className="font-mono text-[11px] text-cyan-300 break-all leading-tight">{tx.hash || "N/A"}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-[10px] text-gray-600 uppercase tracking-wider w-16 shrink-0 pt-0.5">Prev</span>
            <div className="flex items-center gap-1.5">
              <Link2 className="w-3 h-3 text-gray-600 shrink-0" />
              <span className="font-mono text-[11px] text-gray-500 break-all leading-tight">
                {prevHash === "GENESIS" ? (
                  <span className="text-purple-400/70">GENESIS</span>
                ) : (
                  short(prevHash, 6)
                )}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <span className="font-mono text-xs text-cyan-400">{short(tx.sender, 6)}</span>
            <ArrowRight className="w-3 h-3 text-gray-500 shrink-0" />
            <span className="font-mono text-xs text-blue-300">{tx.receiver ? short(tx.receiver, 6) : "—"}</span>
            <span className="ml-auto font-semibold text-xs text-white">{tx.amount} <span className="text-gray-500">tokens</span></span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Block Card (Chain B) ──────────────────────────────────────────────────────
function ChainBBlockCard({ tx, index, prevHash }: { tx: ChainBBlock; index: number; prevHash: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="relative"
    >
      {index > 0 && (
        <div className="absolute left-[22px] -top-3 w-px h-3 bg-green-500/20" />
      )}

      <div className="rounded-xl border border-green-500/20 bg-gradient-to-br from-green-950/20 to-black/40 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 border-b border-green-500/10 bg-green-500/5">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-green-500/20 flex items-center justify-center">
              <span className="text-[9px] font-bold text-green-400">#{index + 1}</span>
            </div>
            <span className="text-xs font-bold text-green-300 uppercase tracking-wider">Block</span>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill status="minted" />
            <span className="text-[10px] text-gray-500">{fmtTime(tx.timestamp)}</span>
          </div>
        </div>

        <div className="px-4 py-3 space-y-2">
          <div className="flex items-start gap-2">
            <span className="text-[10px] text-gray-600 uppercase tracking-wider w-16 shrink-0 pt-0.5">Mint Hash</span>
            <span className="font-mono text-[11px] text-green-300 break-all leading-tight">{tx.mint_hash || "N/A"}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-[10px] text-gray-600 uppercase tracking-wider w-16 shrink-0 pt-0.5">Prev</span>
            <div className="flex items-center gap-1.5">
              <Link2 className="w-3 h-3 text-gray-600 shrink-0" />
              <span className="font-mono text-[11px] text-gray-500 break-all leading-tight">
                {prevHash === "GENESIS" ? (
                  <span className="text-purple-400/70">GENESIS</span>
                ) : (
                  short(prevHash, 6)
                )}
              </span>
            </div>
          </div>
          {tx.source_tx_hash && (
            <div className="flex items-start gap-2">
              <span className="text-[10px] text-gray-600 uppercase tracking-wider w-16 shrink-0 pt-0.5">Source</span>
              <span className="font-mono text-[11px] text-purple-300 break-all leading-tight">{short(tx.source_tx_hash, 6)}</span>
            </div>
          )}
          <div className="flex items-center gap-2 pt-1">
            <Coins className="w-3 h-3 text-green-400 shrink-0" />
            <span className="font-mono text-xs text-green-400">{short(tx.receiver, 6)}</span>
            <span className="ml-auto font-semibold text-xs text-white">{tx.amount} <span className="text-gray-500">tokens</span></span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Relay Event Card ──────────────────────────────────────────────────────────
function RelayEventCard({ event, index }: { event: RelayEvent; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="rounded-xl border border-purple-500/20 bg-gradient-to-br from-purple-950/20 to-black/40 overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-2 border-b border-purple-500/10 bg-purple-500/5">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">Relay #{index + 1}</span>
        </div>
        <StatusPill status={event.status} />
      </div>

      <div className="px-4 py-3 space-y-2">
        {event.source_tx_hash && (
          <div className="flex items-start gap-2">
            <span className="text-[10px] text-gray-600 uppercase tracking-wider w-16 shrink-0 pt-0.5">Src Hash</span>
            <span className="font-mono text-[11px] text-purple-300 break-all leading-tight">{event.source_tx_hash}</span>
          </div>
        )}
        {(event.sender || event.receiver) && (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-cyan-400">{event.sender ? short(event.sender, 5) : "—"}</span>
            <ChevronRight className="w-3 h-3 text-purple-400 shrink-0" />
            <span className="font-mono text-xs text-green-400">{event.receiver ? short(event.receiver, 5) : "—"}</span>
            {event.amount !== undefined && (
              <span className="ml-auto font-semibold text-xs text-white">{event.amount} <span className="text-gray-500">tokens</span></span>
            )}
          </div>
        )}
        {event.error && (
          <p className="text-xs text-red-400 break-all">Error: {event.error}</p>
        )}
        {event.timestamp && (
          <p className="text-[10px] text-gray-600">{fmtTime(event.timestamp)}</p>
        )}
      </div>
    </motion.div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function ChainExplorer() {
  const [chainAData, setChainAData] = useState<ChainABlock[]>([]);
  const [chainBData, setChainBData] = useState<ChainBBlock[]>([]);
  const [relayData, setRelayData] = useState<RelayEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<"explorer" | "feed">("explorer");

  const fetchData = async () => {
    try {
      const [a, b, rly] = await Promise.allSettled([
        fetch("http://localhost:8000/transactions").then(r => r.json()),
        fetch("http://localhost:8001/received-data").then(r => r.json()),
        fetch("http://localhost:8002/relay-log").then(r => r.json()),
      ]);

      if (a.status === "fulfilled") setChainAData((a.value.transactions ?? []).reverse());
      if (b.status === "fulfilled") setChainBData((b.value.data ?? []).reverse());
      if (rly.status === "fulfilled") setRelayData((rly.value.events ?? rly.value ?? []).reverse());

      setLastUpdated(new Date());
    } catch (err) {
      console.error("Explorer fetch error:", err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = async () => {
    setLoading(true);
    await fetchData();
    setLoading(false);
  };

  // ── Build unified live block feed ──────────────────────────────────────────
  const liveBlocks: LiveBlock[] = [
    ...chainAData.map((tx, i) => ({
      number: i + 1,
      hash: tx.hash ?? "",
      prevHash: i === chainAData.length - 1 ? "GENESIS" : (chainAData[i + 1]?.hash ?? "GENESIS"),
      sender: tx.sender,
      receiver: tx.receiver ?? "—",
      amount: tx.amount,
      timestamp: tx.timestamp,
      chain: "A" as const,
    })),
    ...chainBData.map((tx, i) => ({
      number: i + 1,
      hash: tx.mint_hash ?? "",
      prevHash: i === chainBData.length - 1 ? "GENESIS" : (chainBData[i + 1]?.mint_hash ?? "GENESIS"),
      sender: "bridge-relayer",
      receiver: tx.receiver,
      amount: tx.amount,
      timestamp: tx.timestamp,
      chain: "B" as const,
    })),
  ]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 20); // latest 20 blocks

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">🔗 Cross-Chain Explorer</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Live blockchain explorer — Chain A → Bridge → Chain B
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-[11px] text-gray-600">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 text-xs text-gray-400 hover:text-white transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-green-500/20 bg-green-500/5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-[11px] text-green-400 font-medium">Live</span>
          </div>
        </div>
      </div>

      {/* ── Summary Stats ── */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Lock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-xs text-cyan-400 font-semibold uppercase tracking-wider">Chain A Locks</span>
          </div>
          <p className="text-3xl font-bold text-white font-mono">{chainAData.length}</p>
          <p className="text-xs text-gray-500 mt-1">total lock transactions</p>
        </div>
        <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-xs text-purple-400 font-semibold uppercase tracking-wider">Relay Events</span>
          </div>
          <p className="text-3xl font-bold text-white font-mono">{relayData.length}</p>
          <p className="text-xs text-gray-500 mt-1">bridge relay operations</p>
        </div>
        <div className="rounded-xl border border-green-500/20 bg-green-500/5 px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Coins className="w-3.5 h-3.5 text-green-400" />
            <span className="text-xs text-green-400 font-semibold uppercase tracking-wider">Chain B Mints</span>
          </div>
          <p className="text-3xl font-bold text-white font-mono">{chainBData.length}</p>
          <p className="text-xs text-gray-500 mt-1">total minted events</p>
        </div>
      </div>

      {/* ── Tab switcher ── */}
      <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/10 w-fit">
        {[
          { key: "explorer", label: "Chain Explorer", icon: Layers },
          { key: "feed",     label: "Live Block Feed", icon: Cpu },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all ${
              activeTab === key
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* ── Live Block Feed ── */}
      {activeTab === "feed" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Latest Blocks</h3>
            <span className="text-[10px] text-gray-600 ml-1">most recent across both chains</span>
            <span className="ml-auto text-[10px] font-mono text-cyan-500">{liveBlocks.length} blocks</span>
          </div>

          {liveBlocks.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-black/20 py-16 text-center">
              <p className="text-xs text-gray-600">No blocks yet — start a bridge transfer</p>
            </div>
          ) : (
            <AnimatePresence>
              <div className="space-y-2">
                {liveBlocks.map((block, i) => (
                  <LiveBlockCard key={`${block.chain}-${block.hash}-${i}`} block={block} isLatest={i === 0} />
                ))}
              </div>
            </AnimatePresence>
          )}
        </div>
      )}

      {/* ── Three column explorer ── */}
      {activeTab === "explorer" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* 🔵 Chain A */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <Lock className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-cyan-300 uppercase tracking-wider">Chain A</h3>
              <span className="text-[10px] text-gray-600">localhost:8000</span>
              <span className="ml-auto text-[10px] text-cyan-500 font-mono">{chainAData.length} blocks</span>
            </div>

            <AnimatePresence>
              {chainAData.length === 0 ? (
                <div className="rounded-xl border border-cyan-500/10 bg-black/20 py-10 text-center">
                  <p className="text-xs text-gray-600">No lock transactions yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {chainAData.map((tx, i) => (
                    <ChainABlockCard
                      key={tx.id}
                      tx={tx}
                      index={i}
                      prevHash={i === chainAData.length - 1 ? "GENESIS" : (chainAData[i + 1]?.hash ?? "GENESIS")}
                    />
                  ))}
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* 🟣 Bridge */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <Activity className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider">Bridge</h3>
              <span className="text-[10px] text-gray-600">localhost:8002</span>
              <span className="ml-auto text-[10px] text-purple-500 font-mono">{relayData.length} events</span>
            </div>

            <AnimatePresence>
              {relayData.length === 0 ? (
                <div className="rounded-xl border border-purple-500/10 bg-black/20 py-10 text-center">
                  <p className="text-xs text-gray-600">No relay events yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {relayData.map((event, i) => (
                    <RelayEventCard key={i} event={event} index={i} />
                  ))}
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* 🟢 Chain B */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <Coins className="w-4 h-4 text-green-400" />
              <h3 className="text-sm font-bold text-green-300 uppercase tracking-wider">Chain B</h3>
              <span className="text-[10px] text-gray-600">localhost:8001</span>
              <span className="ml-auto text-[10px] text-green-500 font-mono">{chainBData.length} blocks</span>
            </div>

            <AnimatePresence>
              {chainBData.length === 0 ? (
                <div className="rounded-xl border border-green-500/10 bg-black/20 py-10 text-center">
                  <p className="text-xs text-gray-600">No mint transactions yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {chainBData.map((tx, i) => (
                    <ChainBBlockCard
                      key={tx.id ?? i}
                      tx={tx}
                      index={i}
                      prevHash={i === chainBData.length - 1 ? "GENESIS" : (chainBData[i + 1]?.mint_hash ?? "GENESIS")}
                    />
                  ))}
                </div>
              )}
            </AnimatePresence>
          </div>

        </div>
      )}
    </div>
  );
}