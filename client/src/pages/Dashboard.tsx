import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import { Wallet, Lock, Coins, TrendingUp } from "lucide-react";
import WalletConnect from "@/components/bridge/WalletConnect";
import NetworkStatus from "@/components/bridge/NetworkStatus";

import { useEffect, useState } from "react";
import { getBalanceChainA } from "../api/chainA";
import { getBalanceChainB } from "../api/chainB";
import { getTransactions } from "../api/transactions";

export default function Dashboard() {

  // 🔥 REAL STATE
  const [balanceA, setBalanceA] = useState("0");
  const [balanceB, setBalanceB] = useState("0");
  const [txCount, setTxCount] = useState(0);

  // Charts (can stay mock for now)
  const dailyTransfers = [
    { day: "Mon", transfers: 12, volume: 450 },
    { day: "Tue", transfers: 19, volume: 620 },
    { day: "Wed", transfers: 15, volume: 510 },
    { day: "Thu", transfers: 25, volume: 890 },
    { day: "Fri", transfers: 22, volume: 750 },
    { day: "Sat", transfers: 18, volume: 600 },
    { day: "Sun", transfers: 14, volume: 480 },
  ];

  const tokenBridged = [
    { name: "DOT", value: 450, color: "#00d9ff" },
    { name: "USDC", value: 320, color: "#3b82f6" },
    { name: "ETH", value: 230, color: "#8b5cf6" },
  ];

  // 🚀 LOAD REAL DATA
  const loadData = async () => {
    try {
      const address = localStorage.getItem("walletAddress");
      if (!address) return;

      const balA = await getBalanceChainA(address);
      const balB = await getBalanceChainB(address);
      const txs = await getTransactions();

      setBalanceA(String(balA));
      setBalanceB(String(balB));
      setTxCount(txs.length);

    } catch (err) {
      console.error("Dashboard error:", err);
    }
  };

  // 🔁 AUTO REFRESH (INSANE DEMO 🔥)
  useEffect(() => {
    loadData();

    const interval = setInterval(() => {
      loadData();
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // 🎯 DYNAMIC CARDS
  const statCards = [
    {
      icon: Wallet,
      label: "Wallet Balance (Chain A)",
      value: `${balanceA} DOT`,
      change: "",
      color: "from-blue-500/20 to-cyan-500/20",
    },
    {
      icon: Lock,
      label: "Locked Assets (Chain A)",
      value: `${balanceA} DOT`, // you can replace with pallet later
      change: "",
      color: "from-purple-500/20 to-pink-500/20",
    },
    {
      icon: Coins,
      label: "Minted Assets (Chain B)",
      value: `${balanceB} DOT`,
      change: "",
      color: "from-green-500/20 to-emerald-500/20",
    },
    {
      icon: TrendingUp,
      label: "Total Transactions",
      value: txCount.toString(),
      change: "",
      color: "from-orange-500/20 to-red-500/20",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.2 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-blue-950/10 to-black pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="text-4xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-gray-400">Live Blockchain Data</p>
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

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {statCards.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <Card key={index} className={`p-6 bg-gradient-to-br ${stat.color}`}>
                    <div className="flex justify-between">
                      <div>
                        <p className="text-gray-400 text-sm">{stat.label}</p>
                        <p className="text-2xl font-bold text-white">{stat.value}</p>
                      </div>
                      <Icon className="text-blue-400" />
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Charts (optional keep) */}
            <Card className="p-6 bg-white/5">
              <h3 className="text-white mb-4">Daily Transfers</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={dailyTransfers}>
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="transfers" fill="#00d9ff" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

          </div>
        </div>
      </div>
    </div>
  );
}