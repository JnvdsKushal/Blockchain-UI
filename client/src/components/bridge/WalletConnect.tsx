import { Card } from "@/components/ui/card";

export default function WalletConnect() {
  const address = "alice";

  return (
    <Card className="p-6 bg-white/5 border border-white/10">
      <h3 className="text-white font-bold mb-4">Wallet</h3>

      <p className="text-gray-400 text-sm">Connected Account</p>
      <p className="text-cyan-400 font-mono">{address}</p>

      <p className="text-xs text-gray-500 mt-2">
        (Simulated wallet for demo)
      </p>
    </Card>
  );
}