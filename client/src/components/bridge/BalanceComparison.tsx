import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";
import { useChain } from "@/contexts/ChainContext";
import { connectChainB } from "@/api/chainB";
import { ApiPromise } from "@polkadot/api";
import { TrendingDown, TrendingUp, RefreshCw } from "lucide-react";

interface BalanceInfo {
  free: string;
  raw: bigint;
}

const ALICE = "5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY";

function formatBalance(planck: bigint): string {
  return (Number(planck) / 1e10).toFixed(4);
}

export default function BalanceComparison() {
  const { apiA, selectedAccount } = useChain();
  const [apiB, setApiB] = useState<ApiPromise | null>(null);

  const [balanceA, setBalanceA] = useState<BalanceInfo | null>(null);
  const [balanceB, setBalanceB] = useState<BalanceInfo | null>(null);
  const [prevBalanceA, setPrevBalanceA] = useState<BalanceInfo | null>(null);
  const [prevBalanceB, setPrevBalanceB] = useState<BalanceInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<string>("");

  useEffect(() => {
    connectChainB().then(setApiB).catch(console.error);
  }, []);

  const fetchBalances = async () => {
    if (!apiA || !selectedAccount) return;
    setLoading(true);

    try {
      // Save previous
      setPrevBalanceA(balanceA);
      setPrevBalanceB(balanceB);

      // Chain A — user's balance
      const accountInfoA = await apiA.query.system.account(selectedAccount.address) as any;
      const freeA = accountInfoA.data.free.toBigInt();
      setBalanceA({ free: formatBalance(freeA), raw: freeA });

      // Chain B — Alice's balance (mint recipient)
      if (apiB) {
        const accountInfoB = await apiB.query.system.account(ALICE) as any;
        const freeB = accountInfoB.data.free.toBigInt();
        setBalanceB({ free: formatBalance(freeB), raw: freeB });
      }

      setLastRefresh(new Date().toLocaleTimeString());
    } catch (e) {
      console.error("Balance fetch failed:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (apiA && selectedAccount) fetchBalances();
  }, [apiA, selectedAccount, apiB]);

  const getDelta = (current: BalanceInfo | null, prev: BalanceInfo | null) => {
    if (!current || !prev) return null;
    const delta = current.raw - prev.raw;
    if (delta === 0n) return null;
    return {
      value: formatBalance(delta < 0n ? -delta : delta),
      positive: delta > 0n,
    };
  };

  const deltaA = getDelta(balanceA, prevBalanceA);
  const deltaB = getDelta(balanceB, prevBalanceB);

  return (
    <Card className="p-6 bg-white/5 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-white">Account Balance Comparison</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Shows balance change across both chains after each transfer
          </p>
        </div>
        <button
          onClick={fetchBalances}
          disabled={loading}
          className="flex items-center gap-2 text-xs text-gray-400 hover:text-white px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 transition-all"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">

        {/* Chain A */}
        <div className="p-4 rounded-lg bg-cyan-500/5 border border-cyan-500/20 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400" />
            <p className="text-sm font-semibold text-cyan-400">Chain A — 9944</p>
          </div>
          <p className="text-xs text-gray-400">Your wallet (sender)</p>
          <div>
            <motion.p
              key={balanceA?.free}
              initial={{ scale: 1.05, color: "#22d3ee" }}
              animate={{ scale: 1, color: "#ffffff" }}
              className="text-2xl font-bold text-white"
            >
              {balanceA?.free ?? "—"}
            </motion.p>
            <p className="text-xs text-gray-500">DOT</p>
          </div>
          {deltaA && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-center gap-1 text-xs font-semibold ${
                deltaA.positive ? "text-green-400" : "text-red-400"
              }`}
            >
              {deltaA.positive
                ? <TrendingUp className="w-3 h-3" />
                : <TrendingDown className="w-3 h-3" />
              }
              {deltaA.positive ? "+" : "-"}{deltaA.value} DOT since last refresh
            </motion.div>
          )}
        </div>

        {/* Chain B */}
        <div className="p-4 rounded-lg bg-purple-500/5 border border-purple-500/20 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-purple-400" />
            <p className="text-sm font-semibold text-purple-400">Chain B — 9955</p>
          </div>
          <p className="text-xs text-gray-400">Alice (mint recipient)</p>
          <div>
            <motion.p
              key={balanceB?.free}
              initial={{ scale: 1.05, color: "#c084fc" }}
              animate={{ scale: 1, color: "#ffffff" }}
              className="text-2xl font-bold text-white"
            >
              {balanceB?.free ?? "—"}
            </motion.p>
            <p className="text-xs text-gray-500">DOT</p>
          </div>
          {deltaB && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-center gap-1 text-xs font-semibold ${
                deltaB.positive ? "text-green-400" : "text-red-400"
              }`}
            >
              {deltaB.positive
                ? <TrendingUp className="w-3 h-3" />
                : <TrendingDown className="w-3 h-3" />
              }
              {deltaB.positive ? "+" : "-"}{deltaB.value} DOT since last refresh
            </motion.div>
          )}
        </div>
      </div>

      {/* Arrow showing flow */}
      <div className="mt-4 flex items-center gap-3">
        <div className="flex-1 h-px bg-gradient-to-r from-cyan-500/40 to-transparent" />
        <div className="text-xs text-gray-500 flex items-center gap-1">
          <span className="text-cyan-400">Chain A</span>
          <span>→ locked →</span>
          <span className="text-purple-400">Chain B</span>
          <span>→ minted</span>
        </div>
        <div className="flex-1 h-px bg-gradient-to-l from-purple-500/40 to-transparent" />
      </div>

      {lastRefresh && (
        <p className="text-xs text-gray-600 text-center mt-3">Last updated: {lastRefresh}</p>
      )}
    </Card>
  );
}