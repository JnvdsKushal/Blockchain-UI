import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Wallet, Copy, LogOut, Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { useChain } from "@/contexts/ChainContext";

interface WalletConnectProps {
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export default function WalletConnect({ onConnect, onDisconnect }: WalletConnectProps) {
  const {
    connectWallet,
    isWalletConnected,
    accounts,
    selectedAccount,
    setSelectedAccount,
    chainAStatus,
  } = useChain();

  const [copied, setCopied] = useState(false);
  const [showAccounts, setShowAccounts] = useState(false);

  const handleConnect = async () => {
    await connectWallet();
    onConnect?.();
  };

  const handleDisconnect = () => {
    // We don't clear chain connections, just the selected account UI
    onDisconnect?.();
    window.location.reload();
  };

  const handleCopyAddress = () => {
    if (!selectedAccount) return;
    navigator.clipboard.writeText(selectedAccount.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shortAddress = selectedAccount
    ? `${selectedAccount.address.slice(0, 6)}...${selectedAccount.address.slice(-6)}`
    : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl p-6">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
                <Wallet className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-white">Wallet</h3>
            </div>
            {isWalletConnected && (
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full animate-pulse ${
                  chainAStatus === "connected" ? "bg-green-400" :
                  chainAStatus === "syncing" ? "bg-yellow-400" : "bg-red-400"
                }`} />
                <span className="text-xs text-green-400 font-medium capitalize">
                  {chainAStatus}
                </span>
              </div>
            )}
          </div>

          {!isWalletConnected ? (
            <Button
              onClick={handleConnect}
              className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold py-2 rounded-lg transition-all duration-300"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Connect Polkadot Wallet
            </Button>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {/* Account Selector */}
              {accounts.length > 1 && (
                <div className="relative">
                  <button
                    onClick={() => setShowAccounts(!showAccounts)}
                    className="w-full flex items-center justify-between p-3 rounded-lg bg-black/30 border border-white/10 text-white text-sm hover:border-blue-500/30 transition-colors"
                  >
                    <span className="truncate">{selectedAccount?.meta.name || "Select account"}</span>
                    <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0 ml-2" />
                  </button>
                  {showAccounts && (
                    <div className="absolute top-full left-0 right-0 mt-1 z-20 bg-black/90 border border-white/10 rounded-lg overflow-hidden">
                      {accounts.map((acc) => (
                        <button
                          key={acc.address}
                          onClick={() => {
                            setSelectedAccount(acc);
                            setShowAccounts(false);
                          }}
                          className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-white/10 hover:text-white transition-colors border-b border-white/5 last:border-0"
                        >
                          <div className="font-medium">{acc.meta.name}</div>
                          <div className="text-xs text-gray-500 font-mono mt-0.5">
                            {acc.address.slice(0, 16)}...
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Address */}
              <div className="bg-black/30 rounded-lg p-4 border border-white/10">
                <p className="text-xs text-gray-400 mb-2 uppercase tracking-wider">Address</p>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-sm text-cyan-400 font-mono">{shortAddress}</code>
                  <button
                    onClick={handleCopyAddress}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-green-400" />
                    ) : (
                      <Copy className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                </div>
                {selectedAccount?.meta.name && (
                  <p className="text-xs text-gray-500 mt-1">{selectedAccount.meta.name}</p>
                )}
              </div>

              {/* Balance */}
              <div className="bg-black/30 rounded-lg p-4 border border-white/10">
                <p className="text-xs text-gray-400 mb-2 uppercase tracking-wider">Balance (Chain A)</p>
                <BalanceDisplay />
              </div>

              {/* Disconnect */}
              <Button
                onClick={handleDisconnect}
                variant="outline"
                className="w-full border-red-500/30 text-red-400 hover:bg-red-500/10"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Disconnect
              </Button>
            </motion.div>
          )}
        </div>
      </Card>
    </motion.div>
  );
}

// Separate component so balance fetch doesn't re-render the whole card
function BalanceDisplay() {
  const { apiA, selectedAccount } = useChain();
  const [balance, setBalance] = useState<string | null>(null);

  useState(() => {
    if (!apiA || !selectedAccount) return;
    apiA.query.system.account(selectedAccount.address, (info: any) => {
      const free = info.data.free.toHuman();
      setBalance(free);
    });
  });

  return (
    <p className="text-2xl font-bold text-white">
      {balance ?? "Loading..."}
      <span className="text-sm text-gray-400 ml-2">DOT</span>
    </p>
  );
}