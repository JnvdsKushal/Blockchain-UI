import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { TrendingUp, Users, Zap, DollarSign } from "lucide-react";

export default function Analytics() {
  // Mock data
  const monthlyData = [
    { month: "Jan", transfers: 120, volume: 4500, users: 45 },
    { month: "Feb", transfers: 150, volume: 5200, users: 58 },
    { month: "Mar", transfers: 180, volume: 6100, users: 72 },
    { month: "Apr", transfers: 220, volume: 7800, users: 95 },
    { month: "May", transfers: 280, volume: 9500, users: 128 },
    { month: "Jun", transfers: 350, volume: 12000, users: 165 },
  ];

  const tokenData = [
    { name: "DOT", transfers: 450, volume: 15000 },
    { name: "USDC", transfers: 320, volume: 12000 },
    { name: "ETH", transfers: 230, volume: 8500 },
    { name: "Other", transfers: 100, volume: 3500 },
  ];

  const chainData = [
    { name: "Chain A", locked: 5000, pending: 1200 },
    { name: "Chain B", minted: 4800, pending: 1100 },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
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

  const stats = [
    {
      icon: TrendingUp,
      label: "Total Transfers",
      value: "1,500+",
      change: "+24.3%",
      color: "from-blue-500/20 to-cyan-500/20",
    },
    {
      icon: Users,
      label: "Active Users",
      value: "463",
      change: "+12.5%",
      color: "from-purple-500/20 to-pink-500/20",
    },
    {
      icon: DollarSign,
      label: "Total Volume",
      value: "$2.4M",
      change: "+18.7%",
      color: "from-green-500/20 to-emerald-500/20",
    },
    {
      icon: Zap,
      label: "Avg Transfer Time",
      value: "4.2s",
      change: "-5.2%",
      color: "from-orange-500/20 to-red-500/20",
    },
  ];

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
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-2">Bridge Analytics</h1>
          <p className="text-gray-400">Real-time statistics and insights about bridge activity</p>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div key={index} variants={itemVariants}>
                <Card className={`relative overflow-hidden border border-white/10 bg-gradient-to-br ${stat.color} backdrop-blur-xl p-6`}>
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <p className="text-sm text-gray-400 uppercase tracking-wider">{stat.label}</p>
                      <p className="text-2xl font-bold text-white">{stat.value}</p>
                      <p className="text-xs text-green-400 font-medium">{stat.change}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-white/10 border border-white/20">
                      <Icon className="w-6 h-6 text-blue-400" />
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Charts */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8"
        >
          {/* Monthly Transfers */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-6">Monthly Transfers</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="month" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(18,18,24,0.8)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#fff" }}
                  />
                  <Bar dataKey="transfers" fill="#00d9ff" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>

          {/* Monthly Volume */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-6">Monthly Volume (USD)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d9ff" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#00d9ff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="month" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(18,18,24,0.8)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#fff" }}
                  />
                  <Area type="monotone" dataKey="volume" stroke="#00d9ff" fillOpacity={1} fill="url(#colorVolume)" />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>

          {/* Token Distribution */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-6">Token Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={tokenData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(18,18,24,0.8)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#fff" }}
                  />
                  <Legend />
                  <Bar dataKey="transfers" fill="#00d9ff" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="volume" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>

          {/* Chain Status */}
          <motion.div variants={itemVariants}>
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-6">Chain Status</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chainData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(18,18,24,0.8)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#fff" }}
                  />
                  <Legend />
                  <Bar dataKey="locked" fill="#00d9ff" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="minted" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>

          {/* User Growth */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-6">User Growth Trend</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="month" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(18,18,24,0.8)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#fff" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="users"
                    stroke="#00d9ff"
                    strokeWidth={3}
                    dot={{ fill: "#00d9ff", r: 5 }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>
        </motion.div>

        {/* Summary Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
        >
          <Card className="border border-white/10 bg-white/5 backdrop-blur-xl p-8">
            <h2 className="text-2xl font-bold text-white mb-6">Key Metrics Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: "Success Rate", value: "99.8%" },
                { label: "Avg Confirmation Time", value: "4.2 seconds" },
                { label: "Total Assets Bridged", value: "$2.4M+" },
                { label: "Network Uptime", value: "99.99%" },
              ].map((metric, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="p-4 rounded-lg bg-black/30 border border-white/10 text-center"
                >
                  <p className="text-gray-400 text-sm mb-2">{metric.label}</p>
                  <p className="text-2xl font-bold text-white">{metric.value}</p>
                </motion.div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
