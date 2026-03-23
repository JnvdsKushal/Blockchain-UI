import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Clock, Copy, Check } from "lucide-react";
import { useState } from "react";

export interface BridgeRecord {
  id: string;
  amount: string;
  token: string;
  txHashA: string;
  txHashB: string;
  timestamp: string;
  status: "completed" | "pending";
}

interface BridgeHistoryProps {
  records: BridgeRecord[];
}

export default function BridgeHistory({ records }: BridgeHistoryProps) {
  const [copied, setCopied] = useState("");

  const handleCopy = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopied(hash);
    setTimeout(() => setCopied(""), 2000);
  };

  return (
    <Card className="p-6 bg-white/5 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-white">Bridge Transaction History</h3>
        <span className="text-xs text-gray-400 bg-white/5 px-3 py-1 rounded-full border border-white/10">
          {records.length} transfer{records.length !== 1 ? "s" : ""}
        </span>
      </div>

      {records.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-gray-500 text-sm">No transfers yet. Complete a bridge transfer to see it here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {records.map((record) => (
              <motion.div
                key={record.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-4 rounded-lg bg-black/30 border border-white/10 space-y-3"
              >
                {/* Top row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {record.status === "completed" ? (
                      <CheckCircle2 className="w-4 h-4 text-green-400" />
                    ) : (
                      <Clock className="w-4 h-4 text-yellow-400 animate-spin" />
                    )}
                    <span className="text-white font-semibold">
                      {record.amount} {record.token}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${
                      record.status === "completed"
                        ? "bg-green-500/20 border-green-500/30 text-green-400"
                        : "bg-yellow-500/20 border-yellow-500/30 text-yellow-400"
                    }`}>
                      {record.status}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">{record.timestamp}</span>
                </div>

                {/* Chain A tx */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-cyan-500/5 border border-cyan-500/20">
                    <p className="text-xs text-cyan-400 font-semibold mb-1">
                      Chain A — Lock tx (9944)
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="text-xs text-gray-300 font-mono truncate">
                        {record.txHashA.slice(0, 18)}...
                      </code>
                      <button onClick={() => handleCopy(record.txHashA)}>
                        {copied === record.txHashA
                          ? <Check className="w-3 h-3 text-green-400" />
                          : <Copy className="w-3 h-3 text-gray-500 hover:text-gray-300" />
                        }
                      </button>
                    </div>
                  </div>

                  {/* Chain B tx */}
                  <div className="p-3 rounded-lg bg-purple-500/5 border border-purple-500/20">
                    <p className="text-xs text-purple-400 font-semibold mb-1">
                      Chain B — Mint tx (9955)
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="text-xs text-gray-300 font-mono truncate">
                        {record.txHashB
                          ? record.txHashB.slice(0, 18) + "..."
                          : "Pending..."}
                      </code>
                      {record.txHashB && (
                        <button onClick={() => handleCopy(record.txHashB)}>
                          {copied === record.txHashB
                            ? <Check className="w-3 h-3 text-green-400" />
                            : <Copy className="w-3 h-3 text-gray-500 hover:text-gray-300" />
                          }
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Visual link */}
                <div className="flex items-center gap-2 pt-1">
                  <div className="w-2 h-2 rounded-full bg-cyan-400" />
                  <div className="flex-1 h-px bg-gradient-to-r from-cyan-500/50 to-purple-500/50" />
                  <div className="text-xs text-gray-500">cross-chain</div>
                  <div className="flex-1 h-px bg-gradient-to-r from-purple-500/50 to-cyan-500/50" />
                  <div className="w-2 h-2 rounded-full bg-purple-400" />
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </Card>
  );
}