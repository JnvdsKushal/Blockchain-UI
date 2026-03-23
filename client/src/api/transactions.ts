import { connectChainA } from "./chainA";

export async function getTransactions() {
  const api = await connectChainA();

  const events: any = await api.query.system.events();

  const txs: any[] = [];

  events.forEach((record: any, index: number) => {
    const { event } = record;

    if (event.section === "balances" && event.method === "Transfer") {
      const [from, to, amount] = event.data;

      txs.push({
        id: event.hash?.toString() || index.toString(),
        sender: from.toString(),
        amount: (Number(amount.toString()) / 1e12).toFixed(4),
        token: "DOT",
        status: "Completed",
        timestamp: new Date().toLocaleString(),
        hash: record.phase?.toString() || "0x",
      });
    }
  });

  return txs.reverse();
}