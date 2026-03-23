import { motion } from "framer-motion";
import { ArrowRight, Shield, Zap, Globe, Lock, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import InteractiveGlobe from "@/components/ui/interactive-globe";

export default function Landing() {
  const features = [
    {
      icon: Shield,
      title: "Secure Lock Mechanism",
      description:
        "Assets are locked on Chain A with cryptographic verification and time-bound unlock protocols.",
    },
    {
      icon: Zap,
      title: "Lightning-Fast Transfers",
      description:
        "Optimized relayer service ensures minimal latency between lock and mint operations.",
    },
    {
      icon: Globe,
      title: "Multi-Chain Support",
      description:
        "Seamlessly bridge assets across multiple Substrate-based blockchain networks.",
    },
    {
      icon: Lock,
      title: "Proof Verification",
      description:
        "Advanced cryptographic proofs ensure transaction integrity and prevent double-spending.",
    },
    {
      icon: CheckCircle,
      title: "Nonce Tracking",
      description:
        "Sequential nonce tracking prevents replay attacks and ensures transaction ordering.",
    },
    {
      icon: Zap,
      title: "Real-Time Monitoring",
      description:
        "Live dashboard shows chain status, relayer health, and transaction progress.",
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
    <div className="min-h-screen bg-gradient-to-b from-black via-blue-950/10 to-black">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
        {/* Background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
        </div>

        {/* Removed max-w-7xl mx-auto — now w-full with px padding only */}
        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-8"
          >
            <div className="space-y-4">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="inline-block"
              >
                <span className="px-4 py-2 rounded-full bg-blue-500/20 border border-blue-500/30 text-blue-400 text-sm font-semibold">
                  Cross-Chain Bridge
                </span>
              </motion.div>

              <h1 className="text-5xl lg:text-6xl font-bold text-white leading-tight">
                Secure Cross-Chain
                <span className="block bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                  Asset Transfers
                </span>
              </h1>

              <p className="text-lg text-gray-300 leading-relaxed max-w-xl">
                Bridge your assets seamlessly across Substrate-based blockchains with advanced
                security, cryptographic verification, and real-time monitoring.
              </p>
            </div>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Button className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold px-8 py-3 rounded-lg flex items-center justify-center gap-2">
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/5 font-semibold px-8 py-3 rounded-lg"
              >
                Learn More
              </Button>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="grid grid-cols-3 gap-4 pt-8 border-t border-white/10"
            >
              <div>
                <p className="text-2xl font-bold text-white">2</p>
                <p className="text-sm text-gray-400">Supported Chains</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">99.9%</p>
                <p className="text-sm text-gray-400">Uptime</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">&lt;5s</p>
                <p className="text-sm text-gray-400">Avg Transfer</p>
              </div>
            </motion.div>
          </motion.div>

          {/* Right Content - Interactive Globe */}
          <motion.div
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="relative h-96 lg:h-full min-h-96"
          >
            <div className="absolute inset-0 rounded-2xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl">
              <InteractiveGlobe className="w-full h-full" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        {/* Removed max-w-7xl mx-auto */}
        <div className="w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
              Why Choose Our Bridge?
            </h2>
            <p className="text-lg text-gray-400 max-w-2xl mx-auto">
              Enterprise-grade security with cutting-edge blockchain technology
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {features.map((feature, index) => {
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
        </div>
      </section>

      {/* Architecture Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 border-t border-white/10">
        {/* Removed max-w-7xl mx-auto */}
        <div className="w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
              System Architecture
            </h2>
            <p className="text-lg text-gray-400 max-w-2xl mx-auto">
              A robust, multi-layered design for secure asset bridging
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xl p-8 lg:p-12"
          >
            <div className="space-y-6 text-center">
              <div className="flex items-center justify-center gap-4 flex-wrap">
                <div className="px-6 py-3 rounded-lg bg-blue-500/20 border border-blue-500/30 text-white font-semibold">
                  User Interface
                </div>
                <div className="text-gray-400">↓</div>
                <div className="px-6 py-3 rounded-lg bg-blue-500/20 border border-blue-500/30 text-white font-semibold">
                  Polkadot.js API
                </div>
              </div>
              <div className="flex items-center justify-center gap-4 flex-wrap">
                <div className="px-6 py-3 rounded-lg bg-cyan-500/20 border border-cyan-500/30 text-white font-semibold">
                  Chain A (Lock)
                </div>
                <div className="text-gray-400">↓</div>
                <div className="px-6 py-3 rounded-lg bg-purple-500/20 border border-purple-500/30 text-white font-semibold">
                  Relayer Service
                </div>
              </div>
              <div className="flex items-center justify-center gap-4 flex-wrap">
                <div className="px-6 py-3 rounded-lg bg-cyan-500/20 border border-cyan-500/30 text-white font-semibold">
                  Chain B (Mint)
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        {/* Removed max-w-4xl mx-auto */}
        <div className="w-full text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="space-y-8"
          >
            <h2 className="text-4xl lg:text-5xl font-bold text-white">
              Ready to Bridge Your Assets?
            </h2>
            <p className="text-lg text-gray-400">
              Connect your Polkadot wallet and start transferring assets across chains securely.
            </p>
            <Button className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold px-8 py-3 rounded-lg">
              Launch Dashboard
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        </div>
      </section>
    </div>
  );
}