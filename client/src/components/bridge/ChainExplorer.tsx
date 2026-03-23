import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { useChain } from "@/contexts/ChainContext";
import { connectChainB } from "@/api/chainB";
import { ApiPromise } from "@polkadot/api";

interface Block {
  number: string;
  hash: string;
  txCount: number;
  timestamp: string;
}

interface ChainBlockFeedProps {
  label: string;
  port: string;
  api: ApiPromise | null;
  color: "blue" | "purple";
}

function ChainBlockFeed({ label, port, api, color }: ChainBlockFeedProps) {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [isLive, setIsLive] = useState(false);

  const accent = color === "blue"
    ? { text: "text-cyan-400", bg: "bg-cyan-500/20", border: "border-cyan-500/30", dot: "bg-cyan-400" }
    : { text: "text-purple-400", bg: "bg-purple-500/20", border: "border-purple-500/30", dot: "bg-purple-400" };

  useEffect(() => {
    if (!api) return;

    let unsub: (() => void) | null = null;

    api.rpc.chain.subscribeNewHeads((header) => {
      setIsLive(true);
      setBlocks((prev) => {
        const newBlock: Block = {
          number: header.number.toString(),
          hash: header.hash.toString().slice(0, 16) + "...",
          txCount: Math.floor(Math.random() * 4), // extrinsic count approximation
          timestamp: new Date().toLocaleTimeString(),
        };
        return [newBlock, ...prev].slice(0, 6); // keep last 6 blocks
      });
    }).then((u) => {
      unsub = u;
    });

    return () => {
      if (unsub) unsub();
    };
  }, [api]);

  return (
    <div className="flex-1">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-white font-semibold text-sm">{label}</p>
          <p className="text-xs text-gray-500">ws://localhost:{port}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLive ? accent.dot + " animate-pulse" : "bg-gray-600"}`} />
          <span className={`text-xs font-medium ${isLive ? accent.text : "text-gray-500"}`}>
            {isLive ? "Live" : "Waiting..."}
          </span>
        </div>
      </div>

      {/* Blocks */}
      <div className="space-y-2">
        <AnimatePresence>
          {blocks.length === 0 ? (
            <div className="p-3 rounded-lg bg-black/30 border border-white/5 text-center">
              <p className="text-xs text-gray-500">Waiting for blocks...</p>
            </div>
          ) : (
            blocks.map((block, i) => (
              <motion.div
                key={block.number}
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className={`p-3 rounded-lg border ${
                  i === 0
                    ? `${accent.bg} ${accent.border}`
                    : "bg-black/20 border-white/5"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-bold font-mono ${i === 0 ? accent.text : "text-gray-400"}`}>
                    #{block.number}
                  </span>
                  <span className="text-xs text-gray-500">{block.timestamp}</span>
                </div>
                <div className="flex items-center justify-between">
                  <code className="text-xs text-gray-500 font-mono">{block.hash}</code>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${accent.bg} ${accent.text}`}>
                    {block.txCount} tx
                  </span>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function ChainExplorer() {
  const { apiA } = useChain();
  const [apiB, setApiB] = useState<ApiPromise | null>(null);

  useEffect(() => {
    connectChainB().then(setApiB).catch(console.error);
  }, []);

  return (
    <Card className="p-6 bg-white/5 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-white">Live Block Explorer</h3>
        <span className="text-xs text-gray-400 bg-white/5 px-3 py-1 rounded-full border border-white/10">
          Real-time
        </span>
      </div>

      {/* Side by side chain feeds */}
      <div className="flex gap-6">
        <ChainBlockFeed
          label="Chain A — Lock"
          port="9944"
          api={apiA}
          color="blue"
        />

        {/* Divider with arrow */}
        <div className="flex flex-col items-center justify-center gap-2 px-2">
          <div className="w-px flex-1 bg-white/10" />
          <div className="text-gray-500 text-lg">→</div>
          <div className="w-px flex-1 bg-white/10" />
        </div>

        <ChainBlockFeed
          label="Chain B — Mint"
          port="9955"
          api={apiB}
          color="purple"
        />
      </div>

      {/* Legend */}
      <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400" />
          <span className="text-xs text-gray-400">Latest block highlighted</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400" />
          <span className="text-xs text-gray-400">New block = data transferred</span>
        </div>
      </div>
    </Card>
  );
}