import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Clock, AlertCircle, Copy } from "lucide-react";
import { useState } from "react";
import { getTransactions } from "../api/transactions";

export default function Transactions() {
  const [copied, setCopied] = useState("");

  // const transactions = [
  //   {
  //     id: "0x1a2b3c4d5e6f7g8h9i0j",
  //     sender: "1XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  //     amount: "50.0000",
  //     token: "DOT",
  //     status: "Completed",
  //     timestamp: "2 hours ago",
  //     hash: "0x1a2b3c4d5e6f7g8h9i0j",
  //   },
  //   {
  //     id: "0x2b3c4d5e6f7g8h9i0j1k",
  //     sender: "1YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY",
  //     amount: "25.5000",
  //     token: "USDC",
  //     status: "Minted",
  //     timestamp: "4 hours ago",
  //     hash: "0x2b3c4d5e6f7g8h9i0j1k",
  //   },
  //   {
  //     id: "0x3c4d5e6f7g8h9i0j1k2l",
  //     sender: "1ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ",
  //     amount: "100.0000",
  //     token: "DOT",
  //     status: "Relaying",
  //     timestamp: "6 hours ago",
  //     hash: "0x3c4d5e6f7g8h9i0j1k2l",
  //   },
  //   {
  //     id: "0x4d5e6f7g8h9i0j1k2l3m",
  //     sender: "1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  //     amount: "75.2500",
  //     token: "ETH",
  //     status: "Locked",
  //     timestamp: "8 hours ago",
  //     hash: "0x4d5e6f7g8h9i0j1k2l3m",
  //   },
  //   {
  //     id: "0x5e6f7g8h9i0j1k2l3m4n",
  //     sender: "1BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB",
  //     amount: "30.0000",
  //     token: "DOT",
  //     status: "Completed",
  //     timestamp: "1 day ago",
  //     hash: "0x5e6f7g8h9i0j1k2l3m4n",
  //   },
  // ];

  const [transactions, setTransactions] = useState<any[]>([]);
  
  const statusConfig = {
    Completed: { icon: CheckCircle2, color: "text-green-400", bg: "bg-green-500/20", border: "border-green-500/30" },
    Minted: { icon: CheckCircle2, color: "text-blue-400", bg: "bg-blue-500/20", border: "border-blue-500/30" },
    Relaying: { icon: Clock, color: "text-yellow-400", bg: "bg-yellow-500/20", border: "border-yellow-500/30" },
    Locked: { icon: AlertCircle, color: "text-purple-400", bg: "bg-purple-500/20", border: "border-purple-500/30" },
  };

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopied(hash);
    setTimeout(() => setCopied(""), 2000);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3 },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-blue-950/10 to-black pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-2">Transaction History</h1>
          <p className="text-gray-400">View all your bridge transactions and their status</p>
        </motion.div>

        {/* Transactions Table */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <Card className="relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300 uppercase tracking-wider">
                      Lock ID
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300 uppercase tracking-wider">
                      Sender
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300 uppercase tracking-wider">
                      Timestamp
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300 uppercase tracking-wider">
                      Transaction Hash
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => {
                    const statusInfo = statusConfig[tx.status as keyof typeof statusConfig];
                    const StatusIcon = statusInfo.icon;

                    return (
                      <motion.tr
                        key={tx.id}
                        variants={itemVariants}
                        className="border-b border-white/5 hover:bg-white/5 transition-colors duration-200"
                      >
                        <td className="px-6 py-4">
                          <code className="text-xs text-cyan-400 font-mono">{tx.id.slice(0, 12)}...</code>
                        </td>
                        <td className="px-6 py-4">
                          <code className="text-xs text-gray-400 font-mono">{tx.sender.slice(0, 16)}...</code>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-white font-medium">
                            {tx.amount} {tx.token}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${statusInfo.bg} ${statusInfo.border}`}>
                            <StatusIcon className={`w-4 h-4 ${statusInfo.color}`} />
                            <span className={`text-sm font-medium ${statusInfo.color}`}>{tx.status}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-400">{tx.timestamp}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleCopyHash(tx.hash)}
                            className="inline-flex items-center gap-2 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                          >
                            <code className="font-mono">{tx.hash.slice(0, 10)}...</code>
                            {copied === tx.hash ? (
                              <span className="text-green-400">✓</span>
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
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
          {Object.entries(statusConfig).map(([status, config]) => {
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
