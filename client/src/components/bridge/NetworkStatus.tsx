import { Card } from "@/components/ui/card";
import { Network, Activity } from "lucide-react";
import { motion } from "framer-motion";

interface NetworkStatusProps {
  chainAStatus?: "connected" | "disconnected" | "syncing";
  chainBStatus?: "connected" | "disconnected" | "syncing";
  relayerStatus?: "idle" | "processing" | "error";
}

const statusColors = {
  connected: "bg-green-500/20 text-green-400 border-green-500/30",
  disconnected: "bg-red-500/20 text-red-400 border-red-500/30",
  syncing: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  idle: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  processing: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  error: "bg-red-500/20 text-red-400 border-red-500/30",
};

const statusLabels = {
  connected: "Connected",
  disconnected: "Disconnected",
  syncing: "Syncing",
  idle: "Idle",
  processing: "Processing",
  error: "Error",
};

export default function NetworkStatus({
  chainAStatus = "connected",
  chainBStatus = "connected",
  relayerStatus = "idle",
}: NetworkStatusProps) {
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
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3 },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <Card className="relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl p-6">
        {/* Gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-purple-500/20 border border-purple-500/30">
              <Network className="w-5 h-5 text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Network Status</h3>
          </div>

          <motion.div className="space-y-4" variants={containerVariants}>
            {/* Chain A Status */}
            <motion.div variants={itemVariants} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-300 font-medium">
                  Chain A (Lock)
                </span>
                <div className="flex items-center gap-2">
                  <motion.div
                    className="w-2 h-2 rounded-full"
                    animate={{
                      backgroundColor:
                        chainAStatus === "connected"
                          ? "#22c55e"
                          : chainAStatus === "syncing"
                            ? "#eab308"
                            : "#ef4444",
                    }}
                    transition={{ duration: 0.5 }}
                  />
                  <span
                    className={`text-xs px-2 py-1 rounded-md border ${statusColors[chainAStatus]}`}
                  >
                    {statusLabels[chainAStatus]}
                  </span>
                </div>
              </div>
              <div className="h-1 bg-black/30 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-green-500 to-cyan-500"
                  initial={{ width: 0 }}
                  animate={{
                    width:
                      chainAStatus === "connected"
                        ? "100%"
                        : chainAStatus === "syncing"
                          ? "60%"
                          : "0%",
                  }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </motion.div>

            {/* Chain B Status */}
            <motion.div variants={itemVariants} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-300 font-medium">
                  Chain B (Mint)
                </span>
                <div className="flex items-center gap-2">
                  <motion.div
                    className="w-2 h-2 rounded-full"
                    animate={{
                      backgroundColor:
                        chainBStatus === "connected"
                          ? "#22c55e"
                          : chainBStatus === "syncing"
                            ? "#eab308"
                            : "#ef4444",
                    }}
                    transition={{ duration: 0.5 }}
                  />
                  <span
                    className={`text-xs px-2 py-1 rounded-md border ${statusColors[chainBStatus]}`}
                  >
                    {statusLabels[chainBStatus]}
                  </span>
                </div>
              </div>
              <div className="h-1 bg-black/30 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-green-500 to-cyan-500"
                  initial={{ width: 0 }}
                  animate={{
                    width:
                      chainBStatus === "connected"
                        ? "100%"
                        : chainBStatus === "syncing"
                          ? "60%"
                          : "0%",
                  }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </motion.div>

            {/* Relayer Status */}
            <motion.div variants={itemVariants} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-300 font-medium">
                  Relayer Service
                </span>
                <div className="flex items-center gap-2">
                  <motion.div
                    className="w-2 h-2 rounded-full"
                    animate={{
                      backgroundColor:
                        relayerStatus === "idle"
                          ? "#3b82f6"
                          : relayerStatus === "processing"
                            ? "#eab308"
                            : "#ef4444",
                      opacity: relayerStatus === "processing" ? [1, 0.5, 1] : 1,
                    }}
                    transition={{
                      duration: relayerStatus === "processing" ? 1.5 : 0.5,
                      repeat: relayerStatus === "processing" ? Infinity : 0,
                    }}
                  />
                  <span
                    className={`text-xs px-2 py-1 rounded-md border ${statusColors[relayerStatus]}`}
                  >
                    {statusLabels[relayerStatus]}
                  </span>
                </div>
              </div>
              <div className="h-1 bg-black/30 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                  initial={{ width: 0 }}
                  animate={{
                    width:
                      relayerStatus === "idle"
                        ? "100%"
                        : relayerStatus === "processing"
                          ? "75%"
                          : "0%",
                  }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </motion.div>
          </motion.div>
        </div>
      </Card>
    </motion.div>
  );
}
