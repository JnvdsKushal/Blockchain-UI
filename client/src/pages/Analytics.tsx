import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, PieChart, Pie, Cell,
} from "recharts";
import {
  TrendingUp, Users, Zap, DollarSign, Activity, Radio,
  Clock, Cpu, BarChart2, Flame,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { getTransactions } from "../api/transactions";

// ── Derived analytics helpers ─────────────────────────────────────────────────

function groupByDay(txs: any[]): { day: string; transfers: number; volume: number }[] {
  const map: Record<string, { transfers: number; volume: number }> = {};
  txs.forEach((tx) => {
    const ts = tx.timestamp
      ? new Date(tx.timestamp * 1000)
      : tx.created_at
      ? new Date(tx.created_at)
      : null;
    if (!ts) return;
    const key = ts.toLocaleDateString([], { month: "short", day: "numeric" });
    if (!map[key]) map[key] = { transfers: 0, volume: 0 };
    map[key].transfers += 1;
    map[key].volume += Number(tx.amount ?? 0);
  });
  return Object.entries(map).map(([day, v]) => ({ day, ...v }));
}

function groupByToken(txs: any[]): { name: string; transfers: number; volume: number }[] {
  const map: Record<string, { transfers: number; volume: number }> = {};
  txs.forEach((tx) => {
    const token = tx.token ?? "tokens";
    if (!map[token]) map[token] = { transfers: 0, volume: 0 };
    map[token].transfers += 1;
    map[token].volume += Number(tx.amount ?? 0);
  });
  return Object.entries(map).map(([name, v]) => ({ name, ...v }));
}

function buildStatusData(txs: any[]) {
  const isLocked = (t: any) => ["Locked", "lock"].includes(t.status ?? t.tx_type ?? "");
  const isMinted = (t: any) => ["Minted", "minted", "Completed"].includes(t.status ?? "");
  const isRelaying = (t: any) => ["Relaying", "relaying", "pending"].includes(t.status ?? "");
  return [
    { name: "Locked", value: txs.filter(isLocked).length, color: "#8b5cf6" },
    { name: "Minted", value: txs.filter(isMinted).length, color: "#22c55e" },
    { name: "Relaying", value: txs.filter(isRelaying).length, color: "#eab308" },
    { name: "Failed", value: txs.filter((t) => t.status === "failed").length, color: "#ef4444" },
  ].filter((s) => s.value > 0);
}

function buildGrowthData(txs: any[]) {
  const dayMap: Record<string, Set<string>> = {};
  txs.forEach((tx) => {
    const ts = tx.timestamp ? new Date(tx.timestamp * 1000) : null;
    if (!ts) return;
    const key = ts.toLocaleDateString([], { month: "short", day: "numeric" });
    if (!dayMap[key]) dayMap[key] = new Set();
    if (tx.sender) dayMap[key].add(tx.sender);
  });
  const seen = new Set<string>();
  return Object.entries(dayMap).map(([day, senders]) => {
    senders.forEach((s) => seen.add(s));
    return { day, users: seen.size };
  });
}

// ── Activity Heatmap ──────────────────────────────────────────────────────────

function buildHeatmapData(txs: any[]): Record<string, number> {
  const map: Record<string, number> = {};
  txs.forEach((tx) => {
    let ts: Date | null = null;
    if (tx.timestamp) {
      // Handle both seconds (10-digit) and milliseconds (13-digit) unix timestamps
      const raw = Number(tx.timestamp);
      const ms = raw < 1e12 ? raw * 1000 : raw;
      const candidate = new Date(ms);
      if (!isNaN(candidate.getTime())) ts = candidate;
    } else if (tx.created_at) {
      const candidate = new Date(tx.created_at);
      if (!isNaN(candidate.getTime())) ts = candidate;
    }
    if (!ts) return;
    try {
      const key = ts.toISOString().split("T")[0]; // YYYY-MM-DD
      map[key] = (map[key] || 0) + 1;
    } catch {
      // skip unparseable dates
    }
  });
  return map;
}

function ActivityHeatmap({ txs }: { txs: any[] }) {
  const heatmap = buildHeatmapData(txs);
  const maxCount = Math.max(...Object.values(heatmap), 1);

  // Build last 84 days (12 weeks × 7 days)
  const today = new Date();
  const days: { date: string; count: number }[] = [];
  for (let i = 83; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    days.push({ date: key, count: heatmap[key] ?? 0 });
  }

  // Chunk into weeks
  const weeks: { date: string; count: number }[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  function cellColor(count: number) {
    if (count === 0) return "bg-white/5 border-white/5";
    const intensity = count / maxCount;
    if (intensity < 0.25) return "bg-cyan-500/20 border-cyan-500/30";
    if (intensity < 0.5)  return "bg-cyan-500/40 border-cyan-500/50";
    if (intensity < 0.75) return "bg-cyan-400/60 border-cyan-400/70";
    return "bg-cyan-400 border-cyan-300 shadow-[0_0_6px_rgba(0,217,255,0.6)]";
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1 min-w-max">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day, di) => (
              <div
                key={di}
                title={`${day.date}: ${day.count} txs`}
                className={`w-3 h-3 rounded-sm border transition-all duration-300 cursor-default ${cellColor(day.count)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-3">
        <span className="text-[10px] text-gray-600">Less</span>
        {["bg-white/5", "bg-cyan-500/20", "bg-cyan-500/40", "bg-cyan-400/60", "bg-cyan-400"].map((c, i) => (
          <div key={i} className={`w-3 h-3 rounded-sm ${c}`} />
        ))}
        <span className="text-[10px] text-gray-600">More</span>
      </div>
    </div>
  );
}

// ── Block Time Simulation ─────────────────────────────────────────────────────

function BlockTimer({ txCount }: { txCount: number }) {
  const [blockTime, setBlockTime] = useState(0);
  const [blockNumber, setBlockNumber] = useState(1000 + txCount);
  const prevTxCount = useRef(txCount);

  useEffect(() => {
    const interval = setInterval(() => {
      setBlockTime((prev) => {
        // Simulate new block every 6 seconds
        if (prev >= 6) {
          setBlockNumber((b) => b + 1);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Reset timer when new tx arrives
  useEffect(() => {
    if (txCount > prevTxCount.current) {
      setBlockTime(0);
      prevTxCount.current = txCount;
    }
  }, [txCount]);

  const progress = (blockTime / 6) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 uppercase tracking-wider">Block Progress</span>
        <span className="font-mono text-xs text-cyan-400">#{blockNumber.toLocaleString()}</span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
          style={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-gray-600">Next block in</span>
        <span className="text-cyan-400 font-mono font-bold">{6 - blockTime}s</span>
      </div>
      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="rounded-lg bg-black/30 border border-white/5 p-3 text-center">
          <p className="text-[10px] text-gray-600 mb-1">Block Time</p>
          <p className="text-lg font-bold text-white font-mono">~6s</p>
        </div>
        <div className="rounded-lg bg-black/30 border border-white/5 p-3 text-center">
          <p className="text-[10px] text-gray-600 mb-1">Latest Block</p>
          <p className="text-lg font-bold text-cyan-400 font-mono">#{blockNumber}</p>
        </div>
      </div>
    </div>
  );
}

// ── Tooltip styles ────────────────────────────────────────────────────────────
const tooltipStyle = {
  contentStyle: {
    backgroundColor: "rgba(9,9,11,0.95)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "10px",
    fontSize: "12px",
  },
  labelStyle: { color: "#fff", fontWeight: 600 },
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function Analytics() {
  const [txs, setTxs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getTransactions();
        setTxs(data ?? []);
        setLastUpdated(new Date());
      } catch (err) {
        console.error("Analytics fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, []);

  // ── Derived analytics ─────────────────────────────────────────────────────
  const totalTransfers = txs.length;
  const totalVolume = txs.reduce((sum, tx) => sum + Number(tx.amount ?? 0), 0);
  const uniqueUsers = new Set(txs.map((t) => t.sender).filter(Boolean)).size;
  const avgVolume = totalTransfers > 0 ? (totalVolume / totalTransfers).toFixed(2) : "0";

  const dailyData = groupByDay(txs);
  const tokenData = groupByToken(txs);
  const statusData = buildStatusData(txs);
  const growthData = buildGrowthData(txs);

  const completedCount = txs.filter((t) =>
    ["Minted", "minted", "Completed"].includes(t.status ?? "")
  ).length;
  const successRate =
    totalTransfers > 0 ? ((completedCount / totalTransfers) * 100).toFixed(1) : "—";

  // TPS (simple: txs in last 10 seconds / 10)
  const now = Date.now();
  const recentTxs = txs.filter((tx) => {
    const ts = tx.timestamp ? tx.timestamp * 1000 : new Date(tx.created_at ?? 0).getTime();
    return now - ts < 10000;
  });
  const tps = (recentTxs.length / 10).toFixed(2);

  const stats = [
    {
      icon: TrendingUp,
      label: "Total Transfers",
      value: totalTransfers.toLocaleString(),
      sub: "all bridge operations",
      color: "from-blue-500/20 to-cyan-500/20",
      border: "border-cyan-500/20",
    },
    {
      icon: Users,
      label: "Unique Senders",
      value: uniqueUsers.toString(),
      sub: "distinct addresses",
      color: "from-purple-500/20 to-pink-500/20",
      border: "border-purple-500/20",
    },
    {
      icon: DollarSign,
      label: "Total Volume",
      value: totalVolume.toLocaleString(),
      sub: "tokens bridged",
      color: "from-green-500/20 to-emerald-500/20",
      border: "border-green-500/20",
    },
    {
      icon: Zap,
      label: "Avg Transfer Size",
      value: avgVolume,
      sub: "tokens per tx",
      color: "from-orange-500/20 to-red-500/20",
      border: "border-orange-500/20",
    },
    {
      icon: Cpu,
      label: "TPS",
      value: tps,
      sub: "transactions / sec",
      color: "from-cyan-500/20 to-teal-500/20",
      border: "border-teal-500/20",
    },
    {
      icon: BarChart2,
      label: "Success Rate",
      value: totalTransfers > 0 ? `${successRate}%` : "—",
      sub: "completed / total",
      color: "from-pink-500/20 to-rose-500/20",
      border: "border-rose-500/20",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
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
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-2">Bridge Analytics</h1>
            <p className="text-gray-400">Real-time statistics derived from live blockchain activity</p>
          </div>
          <div className="flex items-center gap-3 mt-2">
            {lastUpdated && (
              <span className="text-xs text-gray-600">{lastUpdated.toLocaleTimeString()}</span>
            )}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-green-500/20 bg-green-500/5">
              <Radio className="w-3 h-3 text-green-400 animate-pulse" />
              <span className="text-xs text-green-400 font-medium">Live</span>
            </div>
          </div>
        </motion.div>

        {/* No data state */}
        {!loading && txs.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-8 p-6 rounded-xl border border-yellow-500/20 bg-yellow-500/5 text-center"
          >
            <Activity className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
            <p className="text-yellow-300 text-sm font-medium">No transactions yet</p>
            <p className="text-gray-500 text-xs mt-1">
              Start a bridge transfer and analytics will appear here automatically.
            </p>
          </motion.div>
        )}

        {/* Stats Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8"
        >
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div key={index} variants={itemVariants} className="xl:col-span-1">
                <Card
                  className={`relative overflow-hidden border ${stat.border} bg-gradient-to-br ${stat.color} backdrop-blur-xl p-5`}
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wider leading-tight">{stat.label}</p>
                      <p className="text-xl font-bold text-white font-mono">{stat.value}</p>
                      <p className="text-[10px] text-gray-500">{stat.sub}</p>
                    </div>
                    <div className="p-2 rounded-lg bg-white/10 border border-white/20 shrink-0">
                      <Icon className="w-4 h-4 text-blue-400" />
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Activity Heatmap + Block Timer row */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8"
        >
          {/* Heatmap */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <div className="flex items-center gap-2 mb-1">
                <Flame className="w-4 h-4 text-cyan-400" />
                <h3 className="text-lg font-semibold text-white">Activity Heatmap</h3>
              </div>
              <p className="text-xs text-gray-500 mb-5">Transaction density over the last 12 weeks</p>
              {txs.length === 0 ? (
                <div className="h-[100px] flex items-center justify-center text-gray-600 text-sm">
                  Waiting for transactions…
                </div>
              ) : (
                <ActivityHeatmap txs={txs} />
              )}
            </Card>
          </motion.div>

          {/* Block Timer */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6 h-full">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-purple-400" />
                <h3 className="text-lg font-semibold text-white">Block Timer</h3>
              </div>
              <p className="text-xs text-gray-500 mb-5">Simulated block production</p>
              <BlockTimer txCount={totalTransfers} />
            </Card>
          </motion.div>
        </motion.div>

        {/* Charts */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8"
        >
          {/* Daily Transfers */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-1">Daily Transfers</h3>
              <p className="text-xs text-gray-500 mb-6">real transactions grouped by date</p>
              {dailyData.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-gray-600 text-sm">
                  Waiting for transactions…
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={dailyData} margin={{ left: -16 }}>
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

          {/* Daily Volume */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-1">Daily Volume</h3>
              <p className="text-xs text-gray-500 mb-6">total tokens bridged per day</p>
              {dailyData.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-gray-600 text-sm">
                  Waiting for transactions…
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={dailyData} margin={{ left: -16 }}>
                    <defs>
                      <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00d9ff" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="#00d9ff" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
                    <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
                    <Tooltip {...tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="volume"
                      stroke="#00d9ff"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorVolume)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Card>
          </motion.div>

          {/* Token Distribution */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-1">Token Distribution</h3>
              <p className="text-xs text-gray-500 mb-6">transfers and volume per token type</p>
              {tokenData.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-gray-600 text-sm">
                  Waiting for transactions…
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={tokenData} margin={{ left: -16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
                    <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
                    <Tooltip {...tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: "11px", color: "#9ca3af" }} />
                    <Bar dataKey="transfers" fill="#00d9ff" radius={[6, 6, 0, 0]} maxBarSize={30} />
                    <Bar dataKey="volume" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={30} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>
          </motion.div>

          {/* Status Breakdown Pie */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-1">Status Breakdown</h3>
              <p className="text-xs text-gray-500 mb-6">distribution of transaction states</p>
              {statusData.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-gray-600 text-sm">
                  Waiting for transactions…
                </div>
              ) : (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="60%" height={260}>
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={index} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip {...tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-3">
                    {statusData.map((s, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="text-xs text-gray-300">{s.name}</span>
                        <span className="text-xs font-bold text-white ml-auto pl-3">{s.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </motion.div>

          {/* User Growth */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-1">Cumulative Unique Senders</h3>
              <p className="text-xs text-gray-500 mb-6">unique bridge users over time</p>
              {growthData.length === 0 ? (
                <div className="h-[240px] flex items-center justify-center text-gray-600 text-sm">
                  Waiting for transactions…
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={growthData} margin={{ left: -16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
                    <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
                    <Tooltip {...tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="users"
                      stroke="#00d9ff"
                      strokeWidth={2.5}
                      dot={{ fill: "#00d9ff", r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card>
          </motion.div>
        </motion.div>

        {/* Key Metrics Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
        >
          <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-8">
            <h2 className="text-2xl font-bold text-white mb-6">Key Metrics Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              {[
                { label: "Success Rate", value: txs.length > 0 ? `${successRate}%` : "—" },
                { label: "Total Tokens Bridged", value: totalVolume.toLocaleString() },
                { label: "Unique Bridge Users", value: uniqueUsers.toString() },
                { label: "Avg Transfer Size", value: `${avgVolume} tokens` },
                { label: "Live TPS", value: tps },
              ].map((metric, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="p-4 rounded-xl bg-black/30 border border-white/10 text-center"
                >
                  <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">{metric.label}</p>
                  <p className="text-2xl font-bold text-white font-mono">{metric.value}</p>
                </motion.div>
              ))}
            </div>
          </Card>
        </motion.div>

      </div>
    </div>
  );
}