import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { useChain } from "@/contexts/ChainContext";
import { connectChainB } from "@/api/chainB";
import { ApiPromise } from "@polkadot/api";
import type { Header } from "@polkadot/types/interfaces";

interface ChainEvent {
  id: string;
  chain: "A" | "B";
  section: string;
  method: string;
  blockNumber: string;
  timestamp: string;
}

export default function EventLog() {
  const { apiA } = useChain();
  const [apiB, setApiB] = useState<ApiPromise | null>(null);
  const [events, setEvents] = useState<ChainEvent[]>([]);

  useEffect(() => {
    connectChainB().then(setApiB).catch(console.error);
  }, []);

  // Chain A Subscription
  useEffect(() => {
    if (!apiA) return;
    let unsub: () => void;

    apiA.rpc.chain.subscribeNewHeads(async (header: Header) => {
      const blockHash = await apiA.rpc.chain.getBlockHash(header.number.toNumber());
      const apiAt = await apiA.at(blockHash);
      
      // Fix: Convert Codec to unknown then to any array
      const rawEvents = (await apiAt.query.system.events()) as unknown as any[];

      rawEvents.forEach((record: any) => {
        const { event } = record;
        if (["system", "timestamp"].includes(event.section.toLowerCase())) return;

        setEvents((prev: ChainEvent[]) => {
          const newEvent: ChainEvent = {
            id: `A-${header.number}-${event.section}-${event.method}-${Date.now()}`,
            chain: "A" as const, // Fix: Use 'as const' for literal type
            section: event.section.toString(),
            method: event.method.toString(),
            blockNumber: header.number.toString(),
            timestamp: new Date().toLocaleTimeString(),
          };
          return [newEvent, ...prev].slice(0, 20);
        });
      });
    }).then((u) => { unsub = u; });

    return () => { if (unsub) unsub(); };
  }, [apiA]);

  // Chain B Subscription
  useEffect(() => {
    if (!apiB) return;
    let unsub: () => void;

    apiB.rpc.chain.subscribeNewHeads(async (header: Header) => {
      const blockHash = await apiB.rpc.chain.getBlockHash(header.number.toNumber());
      const apiAt = await apiB.at(blockHash);
      
      // Fix: Convert Codec to unknown then to any array
      const rawEvents = (await apiAt.query.system.events()) as unknown as any[];

      rawEvents.forEach((record: any) => {
        const { event } = record;
        if (["system", "timestamp"].includes(event.section.toLowerCase())) return;

        setEvents((prev: ChainEvent[]) => {
          const newEvent: ChainEvent = {
            id: `B-${header.number}-${event.section}-${event.method}-${Date.now()}`,
            chain: "B" as const, // Fix: Use 'as const' for literal type
            section: event.section.toString(),
            method: event.method.toString(),
            blockNumber: header.number.toString(),
            timestamp: new Date().toLocaleTimeString(),
          };
          return [newEvent, ...prev].slice(0, 20);
        });
      });
    }).then((u: () => void) => { unsub = u; });

    return () => { if (unsub) unsub(); };
  }, [apiB]);

  return (
    <Card className="p-6 bg-white/5 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-white">Live Event Log</h3>
          <p className="text-xs text-gray-500 mt-0.5">Raw events from both chains in real time</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-green-400">Listening</span>
        </div>
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        <AnimatePresence initial={false}>
          {events.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-gray-500 text-sm">Waiting for chain events...</p>
              <p className="text-gray-600 text-xs mt-1">Events will appear here when you make a transfer</p>
            </div>
          ) : (
            events.map((evt) => (
              <motion.div
                key={evt.id}
                initial={{ opacity: 0, x: evt.chain === "A" ? -10 : 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex items-center gap-3 p-3 rounded-lg border text-xs ${
                  evt.chain === "A"
                    ? "bg-cyan-500/5 border-cyan-500/20"
                    : "bg-purple-500/5 border-purple-500/20"
                }`}
              >
                <span className={`shrink-0 px-2 py-0.5 rounded font-bold text-xs ${
                  evt.chain === "A"
                    ? "bg-cyan-500/20 text-cyan-400"
                    : "bg-purple-500/20 text-purple-400"
                }`}>
                  Chain {evt.chain}
                </span>
                <span className="text-white font-mono">
                  {evt.section}.<span className="font-bold">{evt.method}</span>
                </span>
                <span className="text-gray-500 ml-auto shrink-0">
                  #{evt.blockNumber} · {evt.timestamp}
                </span>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
}