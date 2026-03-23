import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Shield, Lock, Eye, Clock, Key, AlertTriangle } from "lucide-react";

export default function Security() {
  const securityFeatures = [
    {
      icon: Lock,
      title: "Lock ID Verification",
      description:
        "Each asset lock is assigned a unique, cryptographically-secure Lock ID. This identifier is verified at every step of the bridge process to ensure the correct assets are being transferred.",
    },
    {
      icon: AlertTriangle,
      title: "Replay Protection",
      description:
        "Advanced replay attack prevention mechanisms ensure that transactions cannot be replayed across different chains or at different times. Each transaction includes chain-specific signatures.",
    },
    {
      icon: Key,
      title: "Nonce Tracking",
      description:
        "Sequential nonce tracking prevents out-of-order execution and ensures transactions are processed in the correct sequence. Each account maintains an incrementing nonce counter.",
    },
    {
      icon: Clock,
      title: "Time-Bound Unlock",
      description:
        "Assets locked on Chain A are protected by time-bound unlock mechanisms. If the mint operation fails within a specified timeframe, assets are automatically returned to the original sender.",
    },
    {
      icon: Eye,
      title: "Proof Verification",
      description:
        "Cryptographic proofs are generated and verified at each step. These proofs confirm the authenticity of transactions and prevent unauthorized asset transfers or double-spending.",
    },
    {
      icon: Shield,
      title: "Multi-Signature Validation",
      description:
        "Critical operations require multiple signatures from authorized relayers. This distributed trust model prevents single points of failure and unauthorized actions.",
    },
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
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4">Security Model</h1>
          <p className="text-lg text-gray-400 max-w-2xl">
            Our bridge system implements multiple layers of cryptographic security and verification mechanisms
            to ensure safe and reliable cross-chain asset transfers.
          </p>
        </motion.div>

        {/* Security Features Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12"
        >
          {securityFeatures.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div key={index} variants={itemVariants}>
                <Card className="relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl p-6 h-full hover:border-blue-500/30 transition-all duration-300 group">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                  <div className="relative z-10 space-y-4">
                    <div className="p-3 rounded-lg bg-blue-500/20 border border-blue-500/30 w-fit">
                      <Icon className="w-6 h-6 text-blue-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">{feature.title}</h3>
                    <p className="text-sm text-gray-400 leading-relaxed">{feature.description}</p>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Security Flow Diagram */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="mb-12"
        >
          <Card className="relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl p-8">
            <h2 className="text-2xl font-bold text-white mb-8">Transfer Security Flow</h2>

            <div className="space-y-6">
              {[
                {
                  step: 1,
                  title: "User Initiates Transfer",
                  description: "User specifies amount and destination chain. Transaction is signed with their private key.",
                },
                {
                  step: 2,
                  title: "Lock on Chain A",
                  description:
                    "Assets are locked with a unique Lock ID. Nonce is incremented. Cryptographic proof is generated.",
                },
                {
                  step: 3,
                  title: "Relayer Verification",
                  description:
                    "Relayer service verifies the lock, checks nonce sequence, and validates proof. Multi-signature approval required.",
                },
                {
                  step: 4,
                  title: "Mint on Chain B",
                  description:
                    "Equivalent wrapped assets are minted on Chain B. Time-bound unlock is set on Chain A as backup.",
                },
                {
                  step: 5,
                  title: "Confirmation",
                  description:
                    "Both chains confirm the transaction. Lock ID is marked as completed. User receives wrapped assets.",
                },
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="flex gap-6 items-start"
                >
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-blue-500/20 border border-blue-500/30">
                      <span className="text-lg font-bold text-blue-400">{item.step}</span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                    <p className="text-gray-400">{item.description}</p>
                  </div>
                  {index < 4 && (
                    <div className="text-gray-500 text-2xl">↓</div>
                  )}
                </motion.div>
              ))}
            </div>
          </Card>
        </motion.div>

        {/* Security Best Practices */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
        >
          <Card className="relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl p-8">
            <h2 className="text-2xl font-bold text-white mb-6">User Security Best Practices</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  title: "Keep Your Keys Safe",
                  description: "Never share your private keys or seed phrases. Store them securely offline if possible.",
                },
                {
                  title: "Verify Addresses",
                  description:
                    "Always verify destination chain addresses before initiating transfers. Double-check Lock IDs.",
                },
                {
                  title: "Use Hardware Wallets",
                  description:
                    "Consider using hardware wallets for large transfers to protect against key compromise.",
                },
                {
                  title: "Monitor Transactions",
                  description:
                    "Regularly check your transaction history and account balance for any unauthorized activity.",
                },
                {
                  title: "Enable Notifications",
                  description:
                    "Set up alerts for large transfers or unusual activity on your account.",
                },
                {
                  title: "Stay Updated",
                  description:
                    "Keep your wallet software and browser extensions updated to the latest secure versions.",
                },
              ].map((practice, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  viewport={{ once: true }}
                  className="p-4 rounded-lg bg-black/30 border border-white/10"
                >
                  <h3 className="text-lg font-semibold text-white mb-2">{practice.title}</h3>
                  <p className="text-sm text-gray-400">{practice.description}</p>
                </motion.div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
