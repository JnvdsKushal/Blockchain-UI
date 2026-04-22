import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Clock, AlertCircle, Copy, RefreshCw, Radio } from "lucide-react";
import { useState, useEffect } from "react";
import { getTransactions } from "../api/transactions";

export default function Transactions() {
  const [copied, setCopied] = useState("");
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const statusConfig: Record<string, { icon: any; color: string; bg: string; border: string }> = {
    Completed: {
      icon: CheckCircle2,
      color: "text-green-400",
      bg: "bg-green-500/20",
      border: "border-green-500/30",
    },
    Minted: {
      icon: CheckCircle2,
      color: "text-blue-400",
      bg: "bg-blue-500/20",
      border: "border-blue-500/30",
    },
    Relaying: {
      icon: Clock,
      color: "text-yellow-400",
      bg: "bg-yellow-500/20",
      border: "border-yellow-500/30",
    },
    Locked: {
      icon: AlertCircle,
      color: "text-purple-400",
      bg: "bg-purple-500/20",
      border: "border-purple-500/30",
    },
    minted: {
      icon: CheckCircle2,
      color: "text-blue-400",
      bg: "bg-blue-500/20",
      border: "border-blue-500/30",
    },
    pending: {
      icon: Clock,
      color: "text-yellow-400",
      bg: "bg-yellow-500/20",
      border: "border-yellow-500/30",
    },
    relaying: {
      icon: Clock,
      color: "text-yellow-400",
      bg: "bg-yellow-500/20",
      border: "border-yellow-500/30",
    },
    failed: {
      icon: AlertCircle,
      color: "text-red-400",
      bg: "bg-red-500/20",
      border: "border-red-500/30",
    },
    lock: {
      icon: AlertCircle,
      color: "text-purple-400",
      bg: "bg-purple-500/20",
      border: "border-purple-500/30",
    },
  };

  const fallbackStatus = {
    icon: Clock,
    color: "text-gray-400",
    bg: "bg-gray-500/20",
    border: "border-gray-500/30",
  };

  // ── Real-time data load ───────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const txs = await getTransactions();
        setTransactions(txs);
        setLastUpdated(new Date());
      } catch (err) {
        console.error("Transactions fetch error:", err);
      } finally {
        setLoading(false);
      }
    }

    load();
    const interval = setInterval(load, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopied(hash);
    setTimeout(() => setCopied(""), 2000);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05, delayChildren: 0.2 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-blue-950/10 to-black pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12 flex items-start justify-between flex-wrap gap-4"
        >
          <div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-2">Transaction History</h1>
            <p className="text-gray-400">Live bridge transactions across Chain A → Chain B</p>
          </div>

          {/* Live indicator */}
          <div className="flex items-center gap-4 mt-2">
            {lastUpdated && (
              <span className="text-xs text-gray-600">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-green-500/20 bg-green-500/5">
              <Radio className="w-3 h-3 text-green-400 animate-pulse" />
              <span className="text-xs text-green-400 font-medium">Live</span>
            </div>
          </div>
        </motion.div>

        {/* Summary pills */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-3 mb-6"
        >
          <div className="px-4 py-2 rounded-full border border-white/10 bg-white/5 text-sm text-white">
            Total: <span className="font-bold text-cyan-400">{transactions.length}</span>
          </div>
          <div className="px-4 py-2 rounded-full border border-green-500/20 bg-green-500/5 text-sm text-white">
            Minted: <span className="font-bold text-green-400">
              {transactions.filter(t => ["Minted", "minted", "Completed"].includes(t.status)).length}
            </span>
          </div>
          <div className="px-4 py-2 rounded-full border border-yellow-500/20 bg-yellow-500/5 text-sm text-white">
            Relaying: <span className="font-bold text-yellow-400">
              {transactions.filter(t => ["Relaying", "relaying", "pending"].includes(t.status)).length}
            </span>
          </div>
          <div className="px-4 py-2 rounded-full border border-purple-500/20 bg-purple-500/5 text-sm text-white">
            Locked: <span className="font-bold text-purple-400">
              {transactions.filter(t => ["Locked", "lock"].includes(t.status ?? t.tx_type)).length}
            </span>
          </div>
        </motion.div>

        {/* Transactions Table */}
        <motion.div variants={containerVariants} initial="hidden" animate="visible">
          <Card className="relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl">

            {/* Loading overlay */}
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                <div className="flex items-center gap-3 text-gray-400">
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span className="text-sm">Loading transactions…</span>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    {["Lock ID / Hash", "Sender", "Receiver", "Amount", "Status", "Time", "TX Hash"].map((h) => (
                      <th
                        key={h}
                        className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 && !loading && (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center text-gray-600 text-sm">
                        No transactions found. Start a bridge transfer to see activity here.
                      </td>
                    </tr>
                  )}

                  {transactions.map((tx, index) => {
                    const statusKey = tx.status ?? tx.tx_type ?? "unknown";
                    const statusInfo = statusConfig[statusKey] ?? fallbackStatus;
                    const StatusIcon = statusInfo.icon;

                    const txId = tx.id ?? tx.lock_id ?? `tx-${index}`;
                    const txHash = tx.hash ?? tx.tx_hash ?? tx.mint_hash ?? "";
                    const sender = tx.sender ?? "—";
                    const receiver = tx.receiver ?? "—";
                    const amount = tx.amount ?? 0;
                    const token = tx.token ?? "tokens";
                    const ts = tx.timestamp
                      ? new Date(tx.timestamp * 1000).toLocaleTimeString()
                      : tx.created_at
                      ? new Date(tx.created_at).toLocaleTimeString()
                      : "—";

                    return (
                      <motion.tr
                        key={txId}
                        variants={itemVariants}
                        className="border-b border-white/5 hover:bg-white/5 transition-colors duration-200"
                      >
                        {/* ID */}
                        <td className="px-6 py-4">
                          <code className="text-xs text-cyan-400 font-mono">
                            {String(txId).slice(0, 14)}…
                          </code>
                        </td>

                        {/* Sender */}
                        <td className="px-6 py-4">
                          <code className="text-xs text-gray-300 font-mono">{sender}</code>
                        </td>

                        {/* Receiver */}
                        <td className="px-6 py-4">
                          <code className="text-xs text-gray-400 font-mono">{receiver}</code>
                        </td>

                        {/* Amount */}
                        <td className="px-6 py-4">
                          <span className="text-white font-semibold">
                            {amount}{" "}
                            <span className="text-gray-400 font-normal text-xs">{token}</span>
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4">
                          <div
                            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${statusInfo.bg} ${statusInfo.border}`}
                          >
                            <StatusIcon className={`w-3.5 h-3.5 ${statusInfo.color}`} />
                            <span className={`text-xs font-semibold capitalize ${statusInfo.color}`}>
                              {statusKey}
                            </span>
                          </div>
                        </td>

                        {/* Time */}
                        <td className="px-6 py-4 text-xs text-gray-500 font-mono">{ts}</td>

                        {/* Hash */}
                        <td className="px-6 py-4">
                          {txHash ? (
                            <button
                              onClick={() => handleCopyHash(txHash)}
                              className="inline-flex items-center gap-2 text-xs text-cyan-400 hover:text-cyan-300 transition-colors group"
                            >
                              <code className="font-mono">{txHash.slice(0, 12)}…</code>
                              {copied === txHash ? (
                                <span className="text-green-400 text-[10px]">✓ copied</span>
                              ) : (
                                <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              )}
                            </button>
                          ) : (
                            <span className="text-gray-600 text-xs">—</span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>

        {/* Legend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {(["Completed", "Minted", "Relaying", "Locked"] as const).map((status) => {
            const config = statusConfig[status];
            const Icon = config.icon;
            return (
              <div key={status} className="flex items-center gap-2">
                <div className={`p-2 rounded-lg ${config.bg} border ${config.border}`}>
                  <Icon className={`w-4 h-4 ${config.color}`} />
                </div>
                <span className="text-sm text-gray-300">{status}</span>
              </div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}