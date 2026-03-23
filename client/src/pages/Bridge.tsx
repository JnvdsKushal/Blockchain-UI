import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRightLeft, CheckCircle2, Clock, Zap, AlertCircle } from "lucide-react";
import { useState, useCallback } from "react";
import WalletConnect from "@/components/bridge/WalletConnect";
import NetworkStatus from "@/components/bridge/NetworkStatus";
import { useChain } from "@/contexts/ChainContext";
import { web3FromSource } from "@polkadot/extension-dapp";
import { mintOnChainB } from "@/api/chainB";
import { ISubmittableResult } from "@polkadot/types/types";
import ChainExplorer from "@/components/bridge/ChainExplorer";
import BridgeHistory, { BridgeRecord } from "@/components/bridge/BridgeHistory";
import BalanceComparison from "@/components/bridge/BalanceComparison";
import EventLog from "@/components/bridge/EventLog";

const steps = [
  { label: "Lock Confirmed on Chain A", icon: CheckCircle2 },
  { label: "Relayer Detected Lock Event", icon: Zap },
  { label: "Mint Submitted on Chain B", icon: Clock },
  { label: "Tokens Minted on Chain B", icon: CheckCircle2 },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const ALICE = "5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY";

export default function Bridge() {
  const { apiA, selectedAccount, isWalletConnected, chainAStatus, chainBStatus } = useChain();

  const [amount, setAmount] = useState("");
  const [selectedToken, setSelectedToken] = useState("DOT");
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferStep, setTransferStep] = useState(-1);
  const [bridgeStage, setBridgeStage] = useState(0);
  const [txHashA, setTxHashA] = useState("");
  const [txHashB, setTxHashB] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [bridgeRecords, setBridgeRecords] = useState<BridgeRecord[]>([]);

  const handleTransfer = useCallback(async () => {
    if (!amount || isTransferring) return;

    if (!isWalletConnected || !selectedAccount) {
      setError("Please connect your Polkadot wallet first.");
      return;
    }
    if (!apiA || chainAStatus !== "connected") {
      setError("Chain A is not connected. Please wait.");
      return;
    }

    setError("");
    setDone(false);
    setIsTransferring(true);
    setTransferStep(-1);
    setBridgeStage(0);
    setTxHashA("");
    setTxHashB("");

    try {
      const injector = await web3FromSource(selectedAccount.meta.source);
      const amountInPlanck = BigInt(Math.floor(parseFloat(amount) * 1e10));

      // ── STEP 1: Lock on Chain A ──
      await new Promise<void>((resolve, reject) => {
        apiA.tx.balances
          .transferKeepAlive(ALICE, amountInPlanck)
          .signAndSend(
            selectedAccount.address,
            { signer: injector.signer },
            (result: ISubmittableResult) => {
              const { status, dispatchError } = result;

              if (dispatchError) {
                if (dispatchError.isModule) {
                  const decoded = apiA.registry.findMetaError(dispatchError.asModule);
                  reject(new Error(`${decoded.section}.${decoded.name}`));
                } else {
                  reject(new Error(dispatchError.toString()));
                }
                return;
              }
              if (status.isInBlock) {
                setTxHashA(status.asInBlock.toString());
                setTransferStep(0);
                setBridgeStage(1);
              }
              if (status.isFinalized) {
                resolve();
              }
            }
          );
      });

      // ── STEP 2: Relayer detects lock ──
      await new Promise((r) => setTimeout(r, 1500));
      setTransferStep(1);
      setBridgeStage(2);

      // ── STEP 3: Mint submitted on Chain B ──
      await new Promise((r) => setTimeout(r, 1500));
      setTransferStep(2);
      setBridgeStage(3);

      const hashB = await mintOnChainB(ALICE, amountInPlanck);
      setTxHashB(hashB);

      // ── STEP 4: Finalized ──
      setTransferStep(3);
      setBridgeStage(4);
      setDone(true);
      setBridgeRecords((prev) => [{
  id: Date.now().toString(),
  amount,
  token: selectedToken,
  txHashA,
  txHashB: hashB,
  timestamp: new Date().toLocaleTimeString(),
  status: "completed",
}, ...prev]);

    } catch (err: any) {
      console.error("Bridge transfer failed:", err);
      setError(err?.message ?? "Transaction failed. Check console for details.");
    } finally {
      setIsTransferring(false);
    }

  }, [amount, isTransferring, apiA, selectedAccount, isWalletConnected, chainAStatus]);

  return (
    <div className="min-h-screen bg-linear-to-b from-black via-blue-950/10 to-black pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4">

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-10">
          <h1 className="text-4xl font-bold text-white">Cross-Chain Bridge</h1>
          <p className="text-gray-400">Transfer assets between chains</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Sidebar */}
          <div className="space-y-6">
            <WalletConnect />
            <NetworkStatus chainAStatus={chainAStatus} chainBStatus={chainBStatus} />
          </div>

          {/* Main */}
          <div className="lg:col-span-2 space-y-6">

            <Card className="p-8 bg-white/5 border border-white/10">
              <h2 className="text-xl font-bold text-white mb-6">Bridge Transfer</h2>

              {/* Error */}
              {error && (
                <div className="flex gap-3 p-4 mb-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              {/* Success */}
              {done && (
                <div className="p-4 mb-4 bg-green-500/10 border border-green-500/30 rounded-lg space-y-3">
                  <p className="text-green-400 font-semibold text-sm">✓ Bridge transfer complete!</p>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Chain A — Lock tx (ws://localhost:9944)</p>
                    <code className="text-xs text-cyan-400 break-all">{txHashA}</code>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Chain B — Mint tx (ws://localhost:9955)</p>
                    <code className="text-xs text-cyan-400 break-all">{txHashB}</code>
                  </div>
                </div>
              )}

              <div className="space-y-4">

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-black/30 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">From</p>
                    <p className="text-sm text-white font-medium">Chain A</p>
                    <p className="text-xs text-gray-500">ws://localhost:9944</p>
                  </div>
                  <div className="p-3 rounded-lg bg-black/30 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">To</p>
                    <p className="text-sm text-white font-medium">Chain B</p>
                    <p className="text-xs text-gray-500">ws://localhost:9955</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-gray-400 uppercase tracking-wider">Token</label>
                  <select
                    value={selectedToken}
                    onChange={(e) => setSelectedToken(e.target.value)}
                    className="w-full p-3 rounded-lg bg-black/40 border border-white/10 text-white outline-none"
                  >
                    <option value="DOT">Polkadot (DOT)</option>
                    <option value="USDC">USD Coin (USDC)</option>
                    <option value="ETH">Ethereum (ETH)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-gray-400 uppercase tracking-wider">Amount</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.0000"
                      disabled={isTransferring}
                      className="w-full p-3 rounded-lg bg-black/40 border border-white/10 text-white placeholder-gray-600 outline-none disabled:opacity-50"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                      {selectedToken}
                    </span>
                  </div>
                </div>

                {!isWalletConnected && (
                  <p className="text-xs text-yellow-400">⚠ Connect your wallet to enable transfers</p>
                )}
                {isWalletConnected && chainAStatus !== "connected" && (
                  <p className="text-xs text-yellow-400">⚠ Waiting for Chain A to connect...</p>
                )}
                {isWalletConnected && chainBStatus !== "connected" && (
                  <p className="text-xs text-yellow-400">⚠ Waiting for Chain B to connect...</p>
                )}

                <Button
                  onClick={handleTransfer}
                  disabled={!amount || isTransferring || !isWalletConnected || chainAStatus !== "connected" || chainBStatus !== "connected"}
                  className="w-full bg-linear-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isTransferring ? (
                    <><Zap className="w-4 h-4 mr-2 animate-spin" />Bridging...</>
                  ) : (
                    <><ArrowRightLeft className="w-4 h-4 mr-2" />Lock & Bridge</>
                  )}
                </Button>
              </div>
            </Card>

            {/* Transfer Progress */}
            {(isTransferring || done) && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="p-8 bg-white/5 border border-white/10">
                  <h3 className="text-lg font-bold text-white mb-6">Transfer Progress</h3>
                  <div className="space-y-4">
                    {steps.map((step, index) => {
                      const Icon = step.icon;
                      const isCompleted = index <= transferStep;
                      const isActive = index === transferStep && isTransferring;
                      return (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-center gap-4"
                        >
                          <motion.div
                            animate={{
                              scale: isActive ? 1.1 : 1,
                              boxShadow: isActive ? "0 0 20px rgba(0,217,255,0.5)" : "none",
                            }}
                            className={`p-3 rounded-full shrink-0 border ${
                              isCompleted
                                ? "bg-green-500/20 border-green-500/30"
                                : "bg-gray-600/20 border-gray-600/30"
                            }`}
                          >
                            <Icon className={`w-5 h-5 ${isCompleted ? "text-green-400" : "text-gray-400"}`} />
                          </motion.div>
                          <p className={`flex-1 font-medium ${isCompleted ? "text-white" : "text-gray-500"}`}>
                            {step.label}
                          </p>
                          {isCompleted && (
                            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-green-400 font-bold">
                              ✓
                            </motion.span>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="mt-6 space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Overall Progress</span>
                      <span className="text-cyan-400 font-semibold">
                        {transferStep < 0 ? 0 : Math.round(((transferStep + 1) / steps.length) * 100)}%
                      </span>
                    </div>
                    <div className="h-2 bg-black/30 rounded-full overflow-hidden border border-white/10">
                      <motion.div
                        className="h-full bg-linear-to-r from-blue-500 to-cyan-500"
                        initial={{ width: 0 }}
                        animate={{
                          width: transferStep < 0 ? "0%" : `${((transferStep + 1) / steps.length) * 100}%`
                        }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                  </div>
                </Card>
              </motion.div>
            )}

            {/* Cross Chain Flow Diagram */}
            <Card className="p-8 bg-white/5 border border-white/10">
              <h3 className="text-lg font-bold text-white mb-6">Cross Chain Transfer Flow</h3>
              <div className="flex items-center">
                {[
                  { stage: 1, label: "Lock Asset", sub: "Chain A :9944" },
                  { stage: 2, label: "Relayer", sub: "Event Listener" },
                  { stage: 3, label: "Mint Tokens", sub: "Chain B :9955" },
                ].map((item, i, arr) => (
                  <div key={item.stage} className="flex items-center flex-1">
                    <div className="text-center flex-1">
                      <motion.div
                        animate={{
                          boxShadow: bridgeStage === item.stage ? "0 0 20px rgba(34,197,94,0.5)" : "none",
                        }}
                        className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto border text-sm font-bold transition-colors duration-500 ${
                          bridgeStage > item.stage
                            ? "bg-green-500/30 border-green-500/50 text-green-400"
                            : bridgeStage === item.stage
                            ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-400"
                            : "bg-black/40 border-white/10 text-gray-500"
                        }`}
                      >
                        {bridgeStage > item.stage ? "✓" : item.stage}
                      </motion.div>
                      <p className={`mt-2 text-sm font-medium transition-colors duration-500 ${
                        bridgeStage >= item.stage ? "text-white" : "text-gray-500"
                      }`}>{item.label}</p>
                      <p className="text-xs text-gray-400">{item.sub}</p>
                    </div>
                    {i < arr.length - 1 && (
                      <motion.div
                        className="h-0.5 flex-1 mx-2"
                        animate={{
                          backgroundColor: bridgeStage > item.stage
                            ? "rgba(34,197,94,0.5)"
                            : "rgba(75,85,99,0.5)"
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </Card>

          </div>
        </div>
      </div>
    </div>
  );
}