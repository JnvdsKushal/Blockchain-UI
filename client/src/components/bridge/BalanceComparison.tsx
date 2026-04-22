import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";

export default function BalanceComparison() {
  const [balanceA, setBalanceA] = useState<number>(0);
  const [balanceB, setBalanceB] = useState<number>(0);

  const fetchBalances = async () => {
    try {
      const resA = await fetch("http://localhost:8000/balance/alice");
      const dataA = await resA.json();

      const resB = await fetch("http://localhost:8001/balance/alice");
      const dataB = await resB.json();

      setBalanceA(dataA.balance);
      setBalanceB(dataB.balance);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchBalances();
  }, []);

  return (
    <Card className="p-6 bg-white/5 border border-white/10">
      <h3 className="text-white font-bold mb-4">Balance Comparison</h3>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-cyan-400">Chain A</p>
          <p className="text-white text-xl">{balanceA}</p>
        </div>

        <div>
          <p className="text-purple-400">Chain B</p>
          <p className="text-white text-xl">{balanceB}</p>
        </div>
      </div>
    </Card>
  );
}