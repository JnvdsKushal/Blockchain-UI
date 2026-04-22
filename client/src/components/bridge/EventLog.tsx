import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";

export default function EventLog() {
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    fetch("http://localhost:8000/transactions")
      .then(res => res.json())
      .then(data => setEvents(data.transactions || []))
      .catch(console.error);
  }, []);

  return (
    <Card className="p-6 bg-white/5 border border-white/10">
      <h3 className="text-white font-bold mb-4">Event Log</h3>

      {events.length === 0 ? (
        <p className="text-gray-400">No events yet</p>
      ) : (
        events.map((e, i) => (
          <div key={i} className="text-sm text-gray-300 mb-2">
            {e.sender} → {e.receiver} ({e.amount}) - {e.message}
          </div>
        ))
      )}
    </Card>
  );
}