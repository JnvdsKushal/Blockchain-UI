import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import {
  BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Wallet, Coins, TrendingUp, Activity, CheckCircle2, DollarSign,
  Radio, Cpu, Clock, Hash, Layers,
} from "lucide-react";
import WalletConnect from "@/components/bridge/WalletConnect";
import NetworkStatus from "@/components/bridge/NetworkStatus";

import { useEffect, useState, useRef } from "react";
import { getBalanceChainA } from "../api/chainA";
import { getBalanceChainB } from "../api/chainB";
import { getTransactions } from "../api/transactions";

// ── Block Number Simulation ───────────────────────────────────────────────────
function useSimulatedBlock(txCount: number) {
  const [blockNumber, setBlockNumber] = useState(1000 + txCount);
  const [blockTime, setBlockTime] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setBlockTime((prev) => {
        if (prev >= 6) {
          setBlockNumber((b) => b + 1);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return { blockNumber, blockTime };
}

export default function Dashboard() {

  // ── Real state ────────────────────────────────────────────────────────────
  const [balanceA, setBalanceA] = useState("0");
  const [balanceB, setBalanceB] = useState("0");
  const [txCount, setTxCount] = useState(0);
  const [totalVolume, setTotalVolume] = useState(0);
  const [relayingCount, setRelayingCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [dailyData, setDailyData] = useState<{ day: string; transfers: number }[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [lastTxTime, setLastTxTime] = useState<string>("—");
  const [tps, setTps] = useState("0.00");
  const txSnapshot = useRef<{ count: number; time: number }>({ count: 0, time: Date.now() });

  const { blockNumber, blockTime } = useSimulatedBlock(txCount);

  // ── Load real data ────────────────────────────────────────────────────────
  const loadData = async () => {
    try {
      const address = localStorage.getItem("walletAddress") ?? "assets1";

      const [balA, balB, txs] = await Promise.allSettled([
        getBalanceChainA(address),
        getBalanceChainB(address),
        getTransactions(),
      ]);

      if (balA.status === "fulfilled") setBalanceA(String(balA.value ?? 0));
      if (balB.status === "fulfilled") setBalanceB(String(balB.value ?? 0));

      if (txs.status === "fulfilled") {
        const list: any[] = txs.value ?? [];

        setTxCount(list.length);

        const vol = list.reduce((sum, tx) => sum + Number(tx.amount ?? 0), 0);
        setTotalVolume(vol);

        const isRelaying = (t: any) =>
          ["Relaying", "relaying", "pending"].includes(t.status ?? "");
        const isCompleted = (t: any) =>
          ["Completed", "Minted", "minted"].includes(t.status ?? "");

        setRelayingCount(list.filter(isRelaying).length);
        setCompletedCount(list.filter(isCompleted).length);

        // Last tx time
        if (list.length > 0) {
          const latest = list[0];
          const ts = latest.timestamp
            ? new Date(latest.timestamp * 1000)
            : latest.created_at
            ? new Date(latest.created_at)
            : null;
          setLastTxTime(ts ? ts.toLocaleTimeString() : "—");
        }

        // TPS calculation
        const now = Date.now();
        const elapsed = (now - txSnapshot.current.time) / 1000;
        if (elapsed > 0) {
          const newTxs = list.length - txSnapshot.current.count;
          if (newTxs > 0) {
            setTps((newTxs / elapsed).toFixed(2));
            txSnapshot.current = { count: list.length, time: now };
          } else if (elapsed > 10) {
            setTps("0.00");
            txSnapshot.current = { count: list.length, time: now };
          }
        }

        // Group by day for chart
        const dayMap: Record<string, number> = {};
        list.forEach((tx) => {
          const ts = tx.timestamp
            ? new Date(tx.timestamp * 1000)
            : tx.created_at
            ? new Date(tx.created_at)
            : null;
          if (!ts) return;
          const key = ts.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
          dayMap[key] = (dayMap[key] || 0) + 1;
        });
        const daily = Object.entries(dayMap)
          .map(([day, transfers]) => ({ day, transfers }))
          .slice(-7);
        setDailyData(daily);
      }

      setLastUpdated(new Date());
    } catch (err) {
      console.error("Dashboard error:", err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  // ── Stat cards ────────────────────────────────────────────────────────────
  const statCards = [
    {
      icon: Wallet,
      label: "Wallet Balance (Chain A)",
      value: `${balanceA} tokens`,
      sub: "localhost:8000",
      color: "from-blue-500/20 to-cyan-500/20",
      border: "border-cyan-500/20",
      iconColor: "text-cyan-400",
    },
    {
      icon: Coins,
      label: "Minted Balance (Chain B)",
      value: `${balanceB} tokens`,
      sub: "localhost:8001",
      color: "from-green-500/20 to-emerald-500/20",
      border: "border-green-500/20",
      iconColor: "text-green-400",
    },
    {
      icon: TrendingUp,
      label: "Total Transactions",
      value: txCount.toLocaleString(),
      sub: "all bridge ops",
      color: "from-purple-500/20 to-pink-500/20",
      border: "border-purple-500/20",
      iconColor: "text-purple-400",
    },
    {
      icon: DollarSign,
      label: "Total Volume",
      value: `${totalVolume.toLocaleString()} tokens`,
      sub: "cumulative bridged",
      color: "from-orange-500/20 to-red-500/20",
      border: "border-orange-500/20",
      iconColor: "text-orange-400",
    },
    {
      icon: Activity,
      label: "Currently Relaying",
      value: relayingCount.toString(),
      sub: "in-flight txs",
      color: "from-yellow-500/20 to-amber-500/20",
      border: "border-yellow-500/20",
      iconColor: "text-yellow-400",
    },
    {
      icon: CheckCircle2,
      label: "Completed",
      value: completedCount.toString(),
      sub: "minted on Chain B",
      color: "from-teal-500/20 to-cyan-500/20",
      border: "border-teal-500/20",
      iconColor: "text-teal-400",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  const tooltipStyle = {
    contentStyle: {
      backgroundColor: "rgba(9,9,11,0.9)",
      border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: "8px",
    },
    labelStyle: { color: "#fff" },
  };

  const blockProgress = (blockTime / 6) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-blue-950/10 to-black pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 flex items-start justify-between flex-wrap gap-4"
        >
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Dashboard</h1>
            <p className="text-gray-400">Live blockchain data — refreshes every 3 seconds</p>
          </div>
          <div className="flex items-center gap-3 mt-2">
            {lastUpdated && (
              <span className="text-xs text-gray-600">
                {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-green-500/20 bg-green-500/5">
              <Radio className="w-3 h-3 text-green-400 animate-pulse" />
              <span className="text-xs text-green-400 font-medium">Live</span>
            </div>
          </div>
        </motion.div>

        {/* ── Top network stats bar ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3"
        >
          {[
            {
              icon: Layers,
              label: "Latest Block",
              value: `#${blockNumber.toLocaleString()}`,
              color: "text-cyan-400",
            },
            {
              icon: Clock,
              label: "Last Tx Time",
              value: lastTxTime,
              color: "text-purple-400",
            },
            {
              icon: Cpu,
              label: "TPS",
              value: tps,
              color: "text-green-400",
            },
            {
              icon: Hash,
              label: "Block Time",
              value: "~6s",
              color: "text-orange-400",
            },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div
                key={i}
                className="flex items-center gap-3 px-4 py-3 rounded-xl border border-white/8 bg-white/3 backdrop-blur-sm"
              >
                <Icon className={`w-4 h-4 ${item.color} shrink-0`} />
                <div className="min-w-0">
                  <p className="text-[10px] text-gray-600 uppercase tracking-wider">{item.label}</p>
                  <p className={`font-mono text-sm font-bold ${item.color} truncate`}>{item.value}</p>
                </div>
              </div>
            );
          })}
        </motion.div>

        {/* Block progress bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] text-gray-600 uppercase tracking-wider">Block Production Progress</span>
            <span className="text-[10px] text-cyan-500 font-mono">next block in {6 - blockTime}s</span>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 rounded-full"
              style={{ width: `${blockProgress}%` }}
              transition={{ duration: 0.8, ease: "linear" }}
            />
          </div>
        </motion.div>

        {/* Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">

          {/* Sidebar */}
          <div className="space-y-6">
            <WalletConnect />
            <NetworkStatus />
          </div>

          {/* Main */}
          <div className="lg:col-span-2 space-y-6">

            {/* Stat cards */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {statCards.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <motion.div key={index} variants={itemVariants}>
                    <Card
                      className={`p-5 bg-gradient-to-br ${stat.color} border ${stat.border} backdrop-blur-xl`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 flex-1 min-w-0">
                          <p className="text-xs text-gray-400 uppercase tracking-wider">{stat.label}</p>
                          <p className="text-xl font-bold text-white truncate font-mono">{stat.value}</p>
                          <p className="text-[11px] text-gray-500">{stat.sub}</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/10 border border-white/10 shrink-0">
                          <Icon className={`w-5 h-5 ${stat.iconColor}`} />
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Daily Transfers Chart */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="p-6 bg-white/5 border border-white/10 backdrop-blur-xl">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-white">Daily Transfers</h3>
                  <span className="text-xs text-gray-500">last 7 days • live data</span>
                </div>
                {dailyData.length === 0 ? (
                  <div className="h-[250px] flex items-center justify-center text-gray-600 text-sm">
                    No transaction data yet
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={dailyData} margin={{ top: 4, right: 4, bottom: 4, left: -16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
                      <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
                      <Tooltip {...tooltipStyle} />
                      <Bar dataKey="transfers" fill="#00d9ff" radius={[6, 6, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Card>
            </motion.div>

            {/* Status breakdown */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="p-6 bg-white/5 border border-white/10 backdrop-blur-xl">
                <h3 className="text-lg font-semibold text-white mb-4">Transaction Breakdown</h3>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: "Completed / Minted", value: completedCount, color: "text-green-400", bar: "bg-green-500" },
                    { label: "Relaying / Pending", value: relayingCount, color: "text-yellow-400", bar: "bg-yellow-400" },
                    { label: "Total Bridged", value: txCount, color: "text-cyan-400", bar: "bg-cyan-500" },
                  ].map((item) => (
                    <div key={item.label} className="space-y-2">
                      <p className="text-xs text-gray-500">{item.label}</p>
                      <p className={`text-2xl font-bold font-mono ${item.color}`}>{item.value}</p>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${item.bar} rounded-full transition-all duration-500`}
                          style={{ width: txCount > 0 ? `${Math.min(100, (item.value / txCount) * 100)}%` : "0%" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>

          </div>
        </div>
      </div>
    </div>
  );
}